<?php
namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class LocalGuideRequest extends Model
{
    protected $casts = ['starts_at'=>'datetime','ends_at'=>'datetime','people'=>'integer','price_per_person'=>'decimal:3'];
    public function guide(): BelongsTo { return $this->belongsTo(LocalGuide::class, 'local_guide_id'); }
    public function user(): BelongsTo { return $this->belongsTo(User::class); }
}
