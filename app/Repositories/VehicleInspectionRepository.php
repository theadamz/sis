<?php

namespace App\Repositories;

use App\Enums\CacheKey;
use App\Enums\InspectionItemResultValue;
use App\Enums\InspectionItemType;
use App\Enums\InspectionType;
use App\Enums\TransactionType;
use App\Enums\VehicleInspectionStatus;
use App\Models\Config\Setup\Site;
use App\Models\DocumentSequence;
use App\Models\Inspection\InspectionDocument;
use App\Models\Inspection\InspectionDocumentLog;
use App\Models\Inspection\InspectionForm;
use App\Models\Inspection\VehicleInspection;
use App\Models\Inspection\VehicleInspectionItemCheck;
use App\Models\User;
use App\Repositories\Contracts\VehicleInspection as VehicleInspectionContract;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

class VehicleInspectionRepository implements VehicleInspectionContract
{

    private string $cacheStore = 'file';

    private function generateInspectionNumber(string $siteId, Carbon $inspectionDate): string
    {
        // variables
        $siteCode = Site::whereId($siteId)->value('code');
        $year = $inspectionDate->year;
        $month = $inspectionDate->month;
        $transactionType = TransactionType::INSVCH;
        $seqLength = $transactionType->getTransNumberLength();
        $newTransactionNumber = "";

        // get document sequence
        $documentSequence = DocumentSequence::query()->where('site_id', $siteId)->where('type', $transactionType->value)->where('year', $year)->where('month', $month);

        // if does not exist then create new row
        if (!$documentSequence->exists()) {
            $documentSequence = $documentSequence->create([
                'site_id' => $siteId,
                'type' => $transactionType->value,
                'year' => $year,
                'month' => $month,
                'next_no' => 1
            ]);
        } else {
            $documentSequence = $documentSequence->first();
        }

        // create newe transaction number
        $newTransactionNumber = $siteCode . '-' . $transactionType->value . '-' . str($year)->substr(-2, 2) . str($documentSequence->next_no)->padLeft($seqLength, '0');

        // update next_no
        $documentSequence->increment('next_no');

        return $newTransactionNumber;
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
        ?array $coordinateStart,
    ): Collection {
        return DB::transaction(function () use ($siteId, $inspectionDate, $inspectionFormId, $inspectedByUserId, $gateId, $containerNo, $sealNo, $registeredVehicleId, $driverIdNo, $driverName, $driverPhoneNo, $arrivalTime, $remark, $inspectionStartedAt, $coordinateStart) {
            // generate inspection document
            $documentNo = $this->generateInspectionNumber(siteId: $siteId, inspectionDate: $inspectionDate);

            // get inspection
            $inspectionForm = InspectionForm::whereId($inspectionFormId)->with(['inspection_flow_stage:id,inspection_flow_id'])->first(['inspection_flow_stage_id']);
            $inspectionFlowStageId = $inspectionForm->inspection_flow_stage_id;
            $inspectionFlowId = $inspectionForm->inspection_flow_stage->inspection_flow_id;

            // create inspection document
            $inspectionDocument = InspectionDocument::create([
                'site_id' => $siteId,
                'inspection_type' => InspectionType::VEHICLE,
                'inspection_no' => $documentNo,
                'inspection_date' => $inspectionDate,
                'inspection_flow_id' => $inspectionFlowId,
                'current_inspection_flow_stage_id' => $inspectionFlowStageId,
                'status' => VehicleInspectionStatus::DRAFT->value
            ]);

            // create vehicle inspection
            $vehicleDocument = VehicleInspection::create([
                'inspection_document_id' => $inspectionDocument->id,
                'inspection_date' => $inspectionDate,
                'inspection_form_id' => $inspectionFormId,
                'inspected_by' => $inspectedByUserId,
                'gate_id' => $gateId,
                'container_no' => $containerNo,
                'seal_no' => $sealNo,
                'registered_vehicle_id' => $registeredVehicleId,
                'driver_id_no' => $driverIdNo,
                'driver_name' => $driverName,
                'driver_phone_no' => $driverPhoneNo,
                'arrival_time' => $arrivalTime,
                'remark' => $remark,
                'inspection_started_at' => $inspectionStartedAt,
                'coordinate_start' => json_encode($coordinateStart),
            ]);

            // create log
            $user = User::whereId($inspectedByUserId)->first(['email', 'name']);
            InspectionDocumentLog::create([
                'inspection_document_id' => $inspectionDocument->id,
                'user_id' => $inspectedByUserId,
                'description' => "{$user->name} ($user->email) created new inspection document {$inspectionDocument->inspection_no}",
            ]);

            return collect([
                'id' => $vehicleDocument->id,
                'inspection_document_id' => $inspectionDocument->id,
                'inspection_no' => $inspectionDocument->inspection_no,
                'inspection_date' => $vehicleDocument->inspection_date,
                'status' => $inspectionDocument->status,
                'current_inspection_flow_stage_id' => $inspectionDocument->current_inspection_flow_stage_id,
            ]);
        });
    }

    public function getVehicleInspection(string $id): ?Collection
    {
        // get data
        $data = VehicleInspection::query()->whereId($id)
            ->with([
                'inspection_document:id,inspection_no',
                'gate:id,code,name',
                'registered_vehicle:id,ownership,reg_no,registered_for',
                'inspection_form.inspection_flow_stage:id,inspection_flow_id,name,order',
                'inspection_form.inspection_flow_stage.inspection_flow:id,inspection_category_id,name,description',
                'inspection_form.inspection_flow_stage.inspection_flow.inspection_category:id,code,name',
            ])->first(['id', 'inspection_document_id', 'inspection_date', 'inspection_form_id', 'gate_id', 'registered_vehicle_id', 'driver_name']);

        if (empty($data)) return null;

        return collect([
            ...$data->only(['id', 'inspection_date', 'driver_name']),
            ...['registered_vehicle_reg_no' => $data->registered_vehicle->reg_no],
            ...['inspection_no' => $data->inspection_document->inspection_no],
            ...['inspection_flow_stage_name' => $data->inspection_form->inspection_flow_stage->name],
            ...['inspection_category_name' => $data->inspection_form->inspection_flow_stage->inspection_flow->inspection_category->name],
        ]);
    }

    public function getInspectionVehicleFormByInspectionId(string $vehicleInspectionId): Collection
    {
        $cacheKey = CacheKey::INSPECTION_FORM->getKeyWithoutRequest($vehicleInspectionId);

        // check if cache exist
        if (Cache::store($this->cacheStore)->has($cacheKey)) {
            return Cache::store($this->cacheStore)->get($cacheKey);
        }

        $form = VehicleInspection::query()->whereId($vehicleInspectionId)
            ->with([
                'inspection_form' => function ($q) {
                    $q->where('inspection_type', InspectionType::VEHICLE->value)->select(['id', 'code', 'name', 'inspection_flow_stage_id']);
                },
                'inspection_form.inspection_flow_stage:id,inspection_flow_id,name,order',
                'inspection_form.inspection_flow_stage.inspection_flow:id,inspection_category_id,name,description',
                'inspection_form.inspection_flow_stage.inspection_flow.inspection_category:id,code,name',
                'inspection_form.inspection_vehicle_form:id,inspection_form_id,use_eta_dest,use_ata_dest,use_duration',
                'inspection_form.inspection_vehicle_form.inspection_vehicle_form_sections' => function ($q) {
                    $q->select(['id', 'inspection_vehicle_form_id', 'description', 'seq', 'is_separate_page'])->orderBy('seq', 'asc');
                },
                'inspection_form.inspection_vehicle_form.inspection_vehicle_form_sections.inspection_vehicle_form_items' => function ($q) {
                    $q->select(['id', 'inspection_vehicle_form_section_id', 'description', 'item_type', 'seq'])->orderBy('seq', 'asc');
                },
            ])
            ->first(['id', 'inspection_form_id']);

        $inspectionForm = [];

        $inspectionForm = collect([
            'id' => $form->inspection_form->id,
            'code' => $form->inspection_form->code,
            'name' => $form->inspection_form->name,
            'inspection_flow_stage_id' => $form->inspection_form->inspection_flow_stage_id,
            'inspection_flow_stage_name' => $form->inspection_form->inspection_flow_stage->name,
            'inspection_flow_stage_order' => $form->inspection_form->inspection_flow_stage->order,
            'inspection_flow_id' => $form->inspection_form->inspection_flow_stage->inspection_flow->id,
            'inspection_flow_name' => $form->inspection_form->inspection_flow_stage->inspection_flow->name,
            'inspection_flow_description' => $form->inspection_form->inspection_flow_stage->inspection_flow->description,
            'inspection_category_id' => $form->inspection_form->inspection_flow_stage->inspection_flow->inspection_category_id,
            'inspection_category_code' => $form->inspection_form->inspection_flow_stage->inspection_flow->inspection_category->code,
            'inspection_category_name' => $form->inspection_form->inspection_flow_stage->inspection_flow->inspection_category->name,
            'inspection_vehicle_form_id' => $form->inspection_form->inspection_vehicle_form->id,
            'inspection_vehicle_form_use_eta_dest' => $form->inspection_form->inspection_vehicle_form->use_eta_dest,
            'inspection_vehicle_form_use_ata_dest' => $form->inspection_form->inspection_vehicle_form->use_ata_dest,
            'inspection_vehicle_form_use_duration' => $form->inspection_form->inspection_vehicle_form->use_duration,
            'inspection_vehicle_form_sections' => $form->inspection_form->inspection_vehicle_form->inspection_vehicle_form_sections->map(function ($section) {
                return [
                    'id' => $section->id,
                    'description' => $section->description,
                    'seq' => $section->seq,
                    'is_separate_page' => $section->is_separate_page,
                    'inspection_vehicle_form_item_checks' => $section->inspection_vehicle_form_items->map(function ($item) {
                        return [
                            'id' => $item->id,
                            'description' => $item->description,
                            'item_type' => $item->item_type,
                            'seq' => $item->seq,
                        ];
                    }),
                ];
            }),
        ]);

        if (!empty($form)) {
            Cache::store($this->cacheStore)->put($cacheKey, $inspectionForm, now()->addHours(1));
        }

        return $inspectionForm;
    }

    public function getInspectionCheckAnswer(string $vehicleInspectionId, string $inspectionVehicleFormItemId): ?Collection
    {
        $data = VehicleInspectionItemCheck::query()->whereVehicleInspectionId($vehicleInspectionId)->whereInspectionVehicleFormItemId($inspectionVehicleFormItemId)
            ->first(['id', 'vehicle_inspection_id', 'inspection_vehicle_form_item_id', 'result', 'remark']);

        return !empty($data) ? collect($data) : null;
    }

    public function getInspectionAdditionalFlagAnswer(string $vehicleInspectionId): ?Collection
    {
        $data = VehicleInspection::query()->whereId($vehicleInspectionId)
            ->first(['id', 'eta_to_dest', 'ata_to_dest', 'duration_start', 'duration_end']);

        return !empty($data) ? collect($data) : null;
    }

    public function saveInspectionItemCheck(
        string $vehicleInspectionId,
        string $inspectionVehicleFormItemId,
        InspectionItemType $inspectionItemType,
        InspectionItemResultValue $inspectionItemResultValue,
        string $userId,
        bool $removePicture,
        ?string $inspectionItemResultPicturePath,
        ?string $remark
    ): Collection {
        try {
            // get picture
            $itemCheckResult = VehicleInspectionItemCheck::whereVehicleInspectionId($vehicleInspectionId)->whereInspectionVehicleFormItemId($inspectionVehicleFormItemId)->value('result');

            DB::beginTransaction();

            // check if item check already exist
            $vehicleInspectionItemCheck = VehicleInspectionItemCheck::whereVehicleInspectionId($vehicleInspectionId)->whereInspectionVehicleFormItemId($inspectionVehicleFormItemId);
            if (!$vehicleInspectionItemCheck->exists()) {
                // create new inspection item check
                $vehicleInspectionItemCheck->create([
                    'vehicle_inspection_id' => $vehicleInspectionId,
                    'inspection_vehicle_form_item_id' => $inspectionVehicleFormItemId,
                    'result' => [
                        'type' => $inspectionItemType->value,
                        'value' => $inspectionItemResultValue->value,
                        'picture' => $inspectionItemResultPicturePath,
                    ],
                    'remark' => $remark,
                ]);

                // create log
                $inspectionDocumentId = VehicleInspection::whereId($vehicleInspectionId)->value('inspection_document_id');
                $user = User::whereId($userId)->first(['email', 'name']);
                InspectionDocumentLog::create([
                    'inspection_document_id' => $inspectionDocumentId,
                    'user_id' => $userId,
                    'description' => "{$user->name} ($user->email) created new inspection check",
                ]);
            } else {
                $vehicleInspectionItemCheck = $vehicleInspectionItemCheck->first();

                // update inspection item check
                $vehicleInspectionItemCheck->update([
                    'result' => [
                        'type' => $inspectionItemType->value,
                        'value' => $inspectionItemResultValue->value,
                        'picture' => empty($itemCheckResult['picture']) ? $inspectionItemResultPicturePath : ($removePicture && !empty($itemCheckResult['picture']) ? null : $itemCheckResult['picture']),
                    ],
                    'remark' => $remark,
                ]);

                // create log
                $inspectionDocumentId = VehicleInspection::whereId($vehicleInspectionId)->value('inspection_document_id');
                $user = User::whereId($userId)->first(['email', 'name']);
                InspectionDocumentLog::create([
                    'inspection_document_id' => $inspectionDocumentId,
                    'user_id' => $userId,
                    'description' => "{$user->name} ($user->email) updated existing inspection check",
                ]);
            }

            DB::commit();

            return collect($vehicleInspectionItemCheck->first(['id', 'vehicle_inspection_id', 'inspection_vehicle_form_item_id', 'result', 'remark']));
        } catch (\Throwable $th) {
            DB::rollBack();

            throw $th;
        }
    }

    public function saveInspectionAdditionalFlagCheck(string $vehicleInspectionId, ?Carbon $ETAToDestination, ?Carbon $ATAToDestination, ?Carbon $durationStart, ?Carbon $durationEnd, string $userId): Collection
    {
        try {
            DB::beginTransaction();

            // get data
            $vehicleInspection = VehicleInspection::find($vehicleInspectionId);

            // update
            $vehicleInspection->update([
                'eta_to_dest' => $ETAToDestination,
                'ata_to_dest' => $ATAToDestination,
                'duration_start' => $durationStart,
                'duration_end' => $durationEnd,
                'inspection_ended_at' => now(),
            ]);

            // check if there was changed from one or more columns
            if ($vehicleInspection->wasChanged(['eta_to_dest', 'ata_to_dest', 'duration_start', 'duration_end'])) {
                // create log
                $inspectionDocumentId = VehicleInspection::whereId($vehicleInspectionId)->value('inspection_document_id');
                $user = User::whereId($userId)->first(['email', 'name']);
                InspectionDocumentLog::create([
                    'inspection_document_id' => $inspectionDocumentId,
                    'user_id' => $userId,
                    'description' => "{$user->name} ($user->email) updated additional flags",
                ]);
            }

            DB::commit();

            return collect($vehicleInspection);
        } catch (\Throwable $th) {
            DB::rollBack();

            throw $th;
        }
    }

    public function viewInspection(string $vehicleInspectionId): ?Collection
    {
        // get inspection document
        $vehicleInspeciton = VehicleInspection::whereId($vehicleInspectionId);
        if (!$vehicleInspeciton->exists()) {
            return null;
        }

        // get record
        $vehicleInspeciton->query()->seelctRaw("id, inspection_document_id, inspection_date, inspection_form_id")->first();

        // get inspection flow
        $inspectionDocument = InspectionDocument::whereId($vehicleInspeciton->inspection_document_id);

        // variables
        $data = collect([]);



        return collect([]);
    }
}
