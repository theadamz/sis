<?php

namespace App\Services;

use App\Enums\InspectionItemResultValue;
use App\Enums\InspectionItemType;
use App\Enums\InspectionType;
use App\Models\Inspection\InspectionForm;
use App\Models\Inspection\VehicleInspectionItemCheck;
use App\Repositories\Contracts\VehicleInspection;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Storage;

class VehicleInspectionService
{
    public function __construct(
        protected VehicleInspection $repository
    ) {}

    public function getVehicleInspectionForm(string $inspectionFormId): Collection
    {
        // get inspection form
        $inspectionForm = InspectionForm::whereId($inspectionFormId)->where('inspection_type', InspectionType::VEHICLE->value)->where('is_publish', true)
            ->with([
                'inspection_vehicle_form:id,inspection_flow_stage_id,inspection_form_id,use_eta_dest,use_ata_dest,use_duration',
                'inspection_flow_stage:id,inspection_flow_id,name',
                'inspection_flow_stage.inspection_flow:id,inspection_category_id,name',
                'inspection_flow_stage.inspection_flow.inspection_category:id,code,name',
            ])
            ->withCount('inspection_vehicle_form_sections as total_sections')
            ->with(['inspection_vehicle_form' => function ($q) {
                $q->withCount('inspection_vehicle_form_items as total_items');
            }])
            ->first(['id', 'code', 'name']);

        $data = collect([
            'id' => $inspectionForm->id,
            'code' => $inspectionForm->code,
            'name' => $inspectionForm->name,
            'inspection_vehicle_form_id' => $inspectionForm->inspection_vehicle_form->id,
            'use_eta_dest' => $inspectionForm->inspection_vehicle_form->use_eta_dest,
            'use_ata_dest' => $inspectionForm->inspection_vehicle_form->use_ata_dest,
            'use_duration' => $inspectionForm->inspection_vehicle_form->use_duration,
            'total_sections' => $inspectionForm->total_sections,
            'total_items' => $inspectionForm->inspection_vehicle_form->total_items,
            'stage' => $inspectionForm->inspection_flow_stage->name,
            'flow' => $inspectionForm->inspection_flow_stage->inspection_flow->name,
            'category' => $inspectionForm->inspection_flow_stage->inspection_flow->inspection_category->name,
        ]);

        return $data;
    }

    public function createInspectionDocument(
        string $siteId,
        Carbon $inspectionDate,
        string $inspectionFormId,
        string $inspectedByUserId,
        string $gateId,
        ?string $containerNo,
        ?string $sealNo,
        string $registeredVehicleId,
        ?string $driverIdNo,
        string $driverName,
        ?string $driverPhoneNo,
        Carbon $arrivalTime,
        ?string $remark,
        ?Carbon $inspectionStartedAt,
        ?array $coordinateStart = [],
    ): Collection {
        return $this->repository->createInspectionDocument(
            siteId: $siteId,
            inspectionDate: $inspectionDate,
            inspectionFormId: $inspectionFormId,
            inspectedByUserId: $inspectedByUserId,
            gateId: $gateId,
            containerNo: $containerNo,
            sealNo: $sealNo,
            registeredVehicleId: $registeredVehicleId,
            driverIdNo: $driverIdNo,
            driverName: $driverName,
            driverPhoneNo: $driverPhoneNo,
            arrivalTime: $arrivalTime,
            remark: $remark,
            inspectionStartedAt: $inspectionStartedAt,
            coordinateStart: $coordinateStart,
        );
    }

    public function getVehicleInspection(string $id): Collection
    {
        return $this->repository->getVehicleInspection(id: $id);
    }

    public function getInspectionVehicleFormByInspectionId(string $vehicleInspectionId): Collection
    {
        return $this->repository->getInspectionVehicleFormByInspectionId(vehicleInspectionId: $vehicleInspectionId);
    }

    public function getInspectionCheckAnswer(string $vehicleInspectionId, ?string $inspectionVehicleFormItemId): ?Collection
    {
        if (empty($vehicleInspectionId) || empty($inspectionVehicleFormItemId)) return null;

        return $this->repository->getInspectionCheckAnswer(vehicleInspectionId: $vehicleInspectionId, inspectionVehicleFormItemId: $inspectionVehicleFormItemId);
    }

    public function getInspectionAdditionalFlagAnswer(string $vehicleInspectionId): ?Collection
    {
        return $this->repository->getInspectionAdditionalFlagAnswer(vehicleInspectionId: $vehicleInspectionId);
    }

    public function saveInspectionItemCheck(
        string $vehicleInspectionId,
        string $inspectionVehicleFormItemId,
        InspectionItemType $inspectionItemType,
        InspectionItemResultValue $inspectionItemResultValue,
        string $userId,
        bool $removePicture,
        ?UploadedFile $inspectionItemResultPicture,
        ?string $remark
    ): Collection {
        // variables
        $path = null;

        try {

            // get previous answer
            $prevAnswer = VehicleInspectionItemCheck::whereVehicleInspectionId($vehicleInspectionId)->whereInspectionVehicleFormItemId($inspectionVehicleFormItemId)->value('result');

            // if inspection item result picture not empty then store it
            if (!empty($inspectionItemResultPicture)) {
                $path = $inspectionItemResultPicture->storeAs(config('setting.other.path_to_upload'), $inspectionItemResultPicture->hashName(), ['disk' => config('setting.other.file_disk_stored')]);

                if (!empty($path)) {
                    $removePicture = false;
                }
            }

            // save inspection check
            $save = $this->repository->saveInspectionItemCheck(
                vehicleInspectionId: $vehicleInspectionId,
                inspectionVehicleFormItemId: $inspectionVehicleFormItemId,
                inspectionItemType: $inspectionItemType,
                inspectionItemResultValue: $inspectionItemResultValue,
                inspectionItemResultPicturePath: $path,
                remark: $remark,
                userId: $userId,
                removePicture: $removePicture,
            );

            // if picture from previous answer is not empty or removePicture = true then remove the file
            if ((!empty($prevAnswer['picture']) && !empty($path)) || !empty($prevAnswer['picture']) && $removePicture) {
                Storage::disk(config('setting.other.file_disk_stored'))->delete($prevAnswer['picture']);
            }

            return $save;
        } catch (\Throwable $e) {
            if (!empty($path)) {
                Storage::disk(config('setting.other.file_disk_stored'))->delete($path);
            }

            throw $e;
        }
    }

    public function saveInspectionAdditionalFlagCheck(
        string $vehicleInspectionId,
        ?Carbon $ETAToDestination,
        ?Carbon $ATAToDestination,
        ?Carbon $durationStart,
        ?Carbon $durationEnd,
        string $userId,
    ): Collection {
        try {
            return $this->repository->saveInspectionAdditionalFlagCheck(
                vehicleInspectionId: $vehicleInspectionId,
                ETAToDestination: $ETAToDestination,
                ATAToDestination: $ATAToDestination,
                durationStart: $durationStart,
                durationEnd: $durationEnd,
                userId: $userId,
            );
        } catch (\Throwable $e) {
            throw $e;
        }
    }

    public function reviewInspection(string $vehicleInspectionId): Collection
    {
        return collect([]);
    }

    public function viewInspection(string $vehicleInspectionId): ?Collection
    {
        return collect([]);
    }
}
