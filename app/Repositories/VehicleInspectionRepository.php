<?php

namespace App\Repositories;

use App\Enums\InspectionType;
use App\Enums\TransactionType;
use App\Enums\VehicleInspectionStatus;
use App\Models\Config\Setup\Site;
use App\Models\DocumentSequence;
use App\Models\Inspection\InspectionDocument;
use App\Models\Inspection\InspectionForm;
use App\Models\Inspection\VehicleInspection;
use App\Repositories\Contracts\VehicleInspection as VehicleInspectionContract;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Throwable;

class VehicleInspectionRepository implements VehicleInspectionContract
{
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
            $documentSequence->create([
                'site_id' => $siteId,
                'type' => $transactionType->value,
                'year' => $year,
                'month' => $month,
                'next_no' => 1
            ]);
        } else {
            $documentSequence->first();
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
        try {
            DB::beginTransaction();

            // generate inspection document
            $documentNo = $this->generateInspectionNumber(siteId: $siteId, inspectionDate: $inspectionDate);

            // get inspection
            $inspectionForm = InspectionForm::whereId($inspectionFormId)->with(['inspection_flow_stage:id,inspection_flow_id'])->first(['inspection_flow_stage_id']);
            $inspectionFlowStageId = $inspectionForm->inspection_flow_stage_id;
            $inspectionFlowId = $inspectionForm->inspection_flow_stage->inspection_flow_id;

            // create inspection document
            $inspectionDocument = InspectionDocument::create([
                'site_idx' => $siteId,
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
                'coordinate_start' => $coordinateStart,
            ]);

            DB::commit();

            return $vehicleDocument->toBase();
        } catch (Throwable $th) {
            DB::rollBack();

            throw $th;
        }
    }
}
