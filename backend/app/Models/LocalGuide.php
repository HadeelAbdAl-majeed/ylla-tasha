<?php
namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class LocalGuide extends Model
{
    protected $fillable = ['location_id','title','bio','languages','meeting_point','duration_minutes','max_people','price_per_person'];
    protected $casts = ['duration_minutes'=>'integer','max_people'=>'integer','price_per_person'=>'decimal:3'];
    public function user(): BelongsTo { return $this->belongsTo(User::class); }
    public function location(): BelongsTo { return $this->belongsTo(Location::class); }
}
