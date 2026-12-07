<?php

namespace App\Services;

use App\Enums\InspectionType;
use App\Exceptions\GeneralException;
use App\Models\Inspection\InspectionForm;
use App\Repositories\Contracts\VehicleInspection;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Http\Response;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Log;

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

    public function getInspectionCheckAnswer(string $vehicleInspectionId, string $inspectionVehicleFormItemId): Collection
    {
        return $this->repository->getInspectionCheckAnswer(vehicleInspectionId: $vehicleInspectionId, inspectionVehicleFormItemId: $inspectionVehicleFormItemId);
    }
}
