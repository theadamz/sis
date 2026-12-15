<?php

namespace App\Models\Inspection;

use App\Helpers\GeneralHelper;
use CalebDW\Laraflake\Casts\AsSnowflake;
use CalebDW\Laraflake\Concerns\HasSnowflakes;
use Illuminate\Database\Eloquent\Casts\AsCollection;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\Auth;
use Spatie\Activitylog\Contracts\Activity;
use Spatie\Activitylog\Support\LogOptions;
use Spatie\Activitylog\Models\Concerns\LogsActivity;

class VehicleInspectionItemCheck extends Model
{
    use HasSnowflakes, LogsActivity;

    public $incrementing = false;
    protected $keyType = 'string';
    protected $guarded = ['created_by', 'updated_by'];
    protected $casts = [
        'id' => AsSnowflake::class,
        'vehicle_inspection_id' => AsSnowflake::class,
        'inspection_vehicle_form_item_id' => AsSnowflake::class,
        'result' => AsCollection::class,
    ];

    protected static function boot()
    {
        parent::boot();

        static::creating(function (VehicleInspectionItemCheck $model) {
            $model->created_by = Auth::id();
        });

        static::updating(function (VehicleInspectionItemCheck $model) {
            $model->updated_by = Auth::id();
        });
    }

    public function getActivitylogOptions(): LogOptions
    {
        return LogOptions::defaults()->logAll()->setDescriptionForEvent(function (string $eventName) {
            return "vehicle inspection item check " . $eventName;
        });
    }

    public function beforeActivityLogged(Activity $activity, string $eventName)
    {
        $activity->properties = $activity->properties->merge(GeneralHelper::getAgentInfo());
    }

    public function vehicle_inspection(): BelongsTo
    {
        return $this->belongsTo(VehicleInspection::class);
    }

    public function inspection_vehicle_form_item(): BelongsTo
    {
        return $this->belongsTo(InspectionVehicleFormItem::class);
    }
}
