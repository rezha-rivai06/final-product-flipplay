<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class Media extends Model
{
    protected $table = 'media';

    protected $fillable = [
        'title',
        'type',
        'genre',
        'rating',
        'release_year',
        'duration_minutes',
        'director',
        'total_episodes',
        'studio',
        'file_path',
        'user_id',
    ];

    protected function casts(): array
    {
        return [
            'rating' => 'float',
            'release_year' => 'integer',
            'duration_minutes' => 'integer',
            'total_episodes' => 'integer',
        ];
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function users(): BelongsToMany
    {
        return $this->belongsToMany(User::class)->withTimestamps();
    }

    public function scopeSearch(Builder $query, ?string $keyword): Builder
    {
        if (blank($keyword)) {
            return $query;
        }

        return $query->where('title', 'like', '%' . trim($keyword) . '%');
    }
}
