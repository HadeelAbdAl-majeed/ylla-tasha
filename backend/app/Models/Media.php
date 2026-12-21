<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\MorphTo;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Support\Facades\Storage;
use Illuminate\Filesystem\FilesystemAdapter;

class Media extends Model
{
    use HasFactory;

    protected $table = 'media';

    protected $fillable = [
        'alt_text_en',
        'alt_text_ar',
        'sort_order',
    ];

    protected function casts(): array
    {
        return [
            'sort_order' => 'integer',
            'is_primary' => 'boolean',
        ];
    }

    public function mediable(): MorphTo
    {
        return $this->morphTo();
    }

    public function scopeImages(Builder $query): Builder
    {
        return $query->where('media_type', 'image');
    }

    public function scopeVideos(Builder $query): Builder
    {
        return $query->where('media_type', 'video');
    }

    public function scopePrimary(Builder $query): Builder
    {
        return $query->where('is_primary', true);
    }

    public function scopeOrdered(Builder $query): Builder
    {
        return $query->orderBy('sort_order')
            ->orderBy('id');
    }

    protected function url(): Attribute
    {
        return Attribute::make(
            get: function (): ?string {
                if (!$this->file_path) {
                    return null;
                }

                /** @var FilesystemAdapter $disk */
                $disk = Storage::disk('public');

                return $disk->url($this->file_path);
            },
        );
    }

    protected function altText(): Attribute
    {
        return Attribute::make(
            get: fn (): ?string => app()->getLocale() === 'ar'
                ? ($this->alt_text_ar ?: $this->alt_text_en)
                : ($this->alt_text_en ?: $this->alt_text_ar),
        );
    }

    protected function isImage(): Attribute
    {
        return Attribute::make(
            get: fn (): bool => $this->media_type === 'image',
        );
    }

    protected function isVideo(): Attribute
    {
        return Attribute::make(
            get: fn (): bool => $this->media_type === 'video',
        );
    }
}