<?php

namespace App\Http\Controllers\Inspection;

use App\Data\Inspection\VehicleInspectionAdditionalFlagCheckStoreData;
use App\Data\Inspection\VehicleInspectionCreateData;
use App\Data\Inspection\VehicleInspectionItemCheckStoreData;
use App\Data\Inspection\VehicleInspectionSelectFormData;
use App\Enums\CacheKey;
use App\Enums\InspectionItemResultValue;
use App\Enums\InspectionItemType;
use App\Enums\InspectionType;
use App\Enums\VehicleOwnership;
use App\Http\Controllers\Controller;
use App\Models\Config\Setup\Gate;
use App\Models\Inspection\InspectionCategory;
use App\Models\Inspection\InspectionDocument;
use App\Models\Inspection\InspectionForm;
use App\Models\Inspection\VehicleInspection;
use App\Services\VehicleInspectionService;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Session;
use Inertia\Inertia;
use Inertia\Response as InertiaResponse;

class VehicleInspectionController extends Controller
{
    private string $cacheStore = 'file';
    protected VehicleInspectionService $service;

    public function __construct(VehicleInspectionService $service)
    {
        $this->service = $service;
    }

    private function getGates(string $siteId)
    {
        $cacheKey = CacheKey::GATE->getKey($siteId);
        if (Cache::store($this->cacheStore)->has($cacheKey)) return Cache::store($this->cacheStore)->get($cacheKey);
        $data = Gate::query()->whereSiteId($siteId)->whereIsActive(true)->get(['id', 'code', 'name']);
        if (!empty($data)) Cache::store($this->cacheStore)->put($cacheKey, $data->toArray(), now()->addDays(1));
        return $data;
    }

    private function getInspectonCategories()
    {
        $cacheKey = CacheKey::INSPECTION_CATEGORY->getKey();
        if (Cache::store($this->cacheStore)->has($cacheKey)) return Cache::store($this->cacheStore)->get($cacheKey);
        $data = InspectionCategory::query()->where('is_active', true)->get(['id', 'code', 'name', 'is_active']);
        if (!empty($data)) Cache::store($this->cacheStore)->put($cacheKey, $data->toArray(), now()->addDays(1));
        return $data;
    }

    private function getInspectonForms(?string $inspectionCategoryId)
    {
        if (empty($inspectionCategoryId)) return [];

        $cacheKey = CacheKey::INSPECTION_FORM->getKey(InspectionType::VEHICLE->value);
        if (Cache::store($this->cacheStore)->has($cacheKey)) return Cache::store($this->cacheStore)->get($cacheKey);

        // get data
        $data = InspectionForm::query()
            ->where('inspection_type', InspectionType::VEHICLE)
            ->where('is_publish', true)
            ->whereHas('inspection_flow_stage', function (Builder $query) use ($inspectionCategoryId) {
                $query->select(["id", "inspection_flow_id", "name", "order"])->where('order', 1)
                    ->whereHas('inspection_flow', function (Builder $query) use ($inspectionCategoryId) {
                        $query->select(['id', 'inspection_category_id', 'name'])->where('inspection_category_id', $inspectionCategoryId);
                    });
            })
            ->get(['id', 'inspection_flow_stage_id', 'code', 'name', 'is_publish']);

        // refactor
        $data = $data->map(fn($model, $key) => [
            'id' => $model->id,
            'code' => $model->code,
            'name' => $model->name,
            'stage_flow_name' => $model->inspection_flow_stage->name,
            'order' => $model->inspection_flow_stage->order,
        ]);

        if (!empty($data)) Cache::store($this->cacheStore)->put($cacheKey, $data->toArray(), now()->addDays(1));
        return $data;
    }

    public function index(Request $request): InertiaResponse
    {
        return Inertia::render("inspection/vehicle/index", [
            'datatable' => fn() => $this->datatable(),
            'inspectionCategories' => Inertia::defer(fn() => $this->getInspectonCategories())->once(),
            'inspectionForms' => Inertia::optional(fn() => $this->getInspectonForms($request->query('inspection_category')))->once(),
        ]);
    }

    public function datatable(): LengthAwarePaginator
    {
        // init
        $request = app(Request::class);
        $cacheKey = CacheKey::INSPECTION_VEHICLE->getKey();

        // check if cache exist
        if (Cache::store($this->cacheStore)->has($cacheKey)) {
            return Cache::store($this->cacheStore)->get($cacheKey);
        }

        // prepare filters
        $perPage = $request->has("per_page") && !empty($request->query('per_page')) && is_numeric($request->query('per_page')) && in_array($request->query('per_page'), config('setting.page.limits')) ? $request->query('per_page') : config('setting.page.default_limit');
        $page = $request->has("page") && !empty($request->query('page')) && is_numeric($request->query('page')) ? $request->query('page') : 1;
        $search = $request->has("search") && str($request->query('search'))->isNotEmpty() ? $request->query('search') : null;

        // handling sort filter
        $sort = ['id', 'asc'];
        if ($request->has("sort") && !empty($request->query('sort'))) {
            $sort = str($request->query('sort'))->explode('.');
            if (!in_array($sort[1], ['asc', 'desc'])) {
                $sort[1] = 'asc';
            }
        }

        // prepare paginate and order by
        $data = InspectionDocument::query()->selectRaw("id, inspection_no, inspection_date, inspection_flow_id, current_inspection_flow_stage_id, status")
            ->with([
                'inspection_flow:id,inspection_category_id,name',
                'inspection_flow.inspection_category:id,name',
                'inspection_flow_stage_current:id,inspection_flow_id,name,order',
            ])
            // ->withCount(['inspection_flow.inspection_flow_stages'])
            ->where('site_id', Session::get('site_id'))->where('inspection_type', InspectionType::VEHICLE);

        // filter with search
        $data->when(!empty(str($search)->trim()), function ($query) use ($search) {
            $query->where(function ($query) use ($search) {
                $query->where('inspection_no', 'ilike', "%{$search}%");
            });
        });

        $data->when($request->has('status'), function ($query) use ($request) {
            $query->where('status', $request->query('status'));
        });


        // order by
        $data->orderBy($sort[0], $sort[1]);

        // send link with query string and only send needed data
        $data = $data->paginate($perPage, page: $page)->withQueryString()
            ->through(fn($rec) => [
                'id' => $rec->id,
                'inspection_no' => $rec->inspection_no,
                'inspection_date' => $rec->inspection_date,
                'status' => $rec->status,
                // 'stage_current' => $rec->inspection_flow_stage_current->name,
                // 'stage_total' => $rec->stage_currnet,
            ]);

        // set cache
        Cache::store($this->cacheStore)->put($cacheKey, $data, now()->addHours(1));

        return $data;
    }

    public function create(VehicleInspectionSelectFormData $validated): InertiaResponse
    {
        // get inspection form info
        $inspectionForm = $this->service->getVehicleInspectionForm($validated->inspection_form);

        $vehicleOwnerships = function () {
            return collect(VehicleOwnership::cases())->map(function ($item) {
                return [
                    'value' => $item->value,
                    'label' => $item->getName()
                ];
            });
        };

        return Inertia::render("inspection/vehicle/create", [
            'inspectionForm' => $inspectionForm,
            'gates' => Inertia::defer(fn() => $this->getGates(Session::get('site_id')))->once(),
            'vehicleOwnerships' => $vehicleOwnerships,
        ]);
    }

    public function store(VehicleInspectionCreateData $validated): RedirectResponse
    {
        $vehicleInspection = $this->service->createInspectionDocument(
            siteId: Session::get('site_id'),
            inspectionDate: now(),
            inspectionFormId: $validated->inspection_form,
            inspectedByUserId: Auth::id(),
            gateId: $validated->gate,
            containerNo: $validated->container_no,
            sealNo: $validated->seal_no,
            registeredVehicleId: $validated->registered_vehicle,
            driverIdNo: $validated->driver_id_no,
            driverName: $validated->driver_name,
            driverPhoneNo: $validated->driver_phone_no,
            arrivalTime: $validated->arrival_time,
            remark: $validated->remark,
            inspectionStartedAt: now(),
        );

        // toast
        Inertia::flash([
            'toast' => [
                'variant' => 'success',
                'title' => 'Your inspection number ' . $vehicleInspection['inspection_no'],
                'message' => "New vehicle inspection has been created.",
            ],
        ]);

        return to_route('inspection.vehicle.check', ['vehicleInspectionId' => $vehicleInspection['id']]);
    }

    public function show(Request $request): InertiaResponse
    {
        return Inertia::render("inspection/vehicle/show", [
            'inspectionCategories' => Inertia::defer(fn() => $this->getInspectonCategories())->once(),
        ]);
    }

    public function check(Request $request, string $vehicleInspectionId): InertiaResponse|RedirectResponse
    {
        if (!VehicleInspection::whereId($vehicleInspectionId)->exists()) {
            // toast
            Inertia::flash([
                'toast' => [
                    'variant' => 'warning',
                    'title' => 'Not found',
                    'message' => "Vehicle inspection not found, please create new one.",
                ],
            ]);

            return to_route('inspection.vehicle.index');
        }

        return Inertia::render("inspection/vehicle/check", [
            'vehicleInspectionId' => $vehicleInspectionId,
            'inspectionVehicleForm' => Inertia::defer(fn() => $this->service->getInspectionVehicleFormByInspectionId(vehicleInspectionId: $vehicleInspectionId))->once(),
            'vehicleInspection' => Inertia::defer(fn() => $this->service->getVehicleInspection(id: $vehicleInspectionId))->once(),
            'itemCheckAnswer' => Inertia::optional(fn() => $this->service->getInspectionCheckAnswer(vehicleInspectionId: $vehicleInspectionId, inspectionVehicleFormItemId: $request->query('inspection_vehicle_form_item')))->once($request->has('inspection_vehicle_form_item')),
            'additionalFlagAnswer' => Inertia::optional(fn() => $this->service->getInspectionAdditionalFlagAnswer(vehicleInspectionId: $vehicleInspectionId))->once(),
        ]);
    }

    public function checkStore(VehicleInspectionItemCheckStoreData $validated): RedirectResponse
    {
        $itemCheck = $this->service->saveInspectionItemCheck(
            vehicleInspectionId: $validated->vehicle_inspection,
            inspectionVehicleFormItemId: $validated->inspection_vehicle_form_item,
            inspectionItemType: InspectionItemType::tryFrom($validated->result_type),
            inspectionItemResultValue: InspectionItemResultValue::tryFrom($validated->result_value),
            inspectionItemResultPicture: $validated->result_picture,
            remark: $validated->remark,
            userId: Auth::id(),
            removePicture: $validated->remove_picture,
        );

        return to_route('inspection.vehicle.check', ['vehicleInspectionId' => $itemCheck['vehicle_inspection_id']]);
    }

    public function checkStoreAdditionalFlag(VehicleInspectionAdditionalFlagCheckStoreData $validated): RedirectResponse
    {
        $additionalFlag = $this->service->saveInspectionAdditionalFlagCheck(
            vehicleInspectionId: $validated->vehicle_inspection,
            ETAToDestination: $validated->eta_to_dest,
            ATAToDestination: $validated->ata_to_dest,
            durationStart: $validated->duration_start,
            durationEnd: $validated->duration_end,
            userId: Auth::id(),
        );

        return to_route('inspection.vehicle.show', ['id' => $additionalFlag['id']]);
    }

    public function checkReview(string $vehicleInspectionId): InertiaResponse
    {
        $review = $this->service->reviewInspection(
            vehicleInspectionId: $vehicleInspectionId,
        );

        return Inertia::render("inspection/vehicle/check", [
            'vehicleInspectionId' => $vehicleInspectionId,
            'inspectionVehicleForm' => Inertia::defer(fn() => $this->service->getInspectionVehicleFormByInspectionId(vehicleInspectionId: $vehicleInspectionId))->once(),
            'vehicleInspection' => Inertia::defer(fn() => $this->service->getVehicleInspection(id: $vehicleInspectionId))->once(),
        ]);
    }
}
