<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\MediaResource;
use App\Models\Media;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class MediaController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $keyword = $request->query('search') ?? $request->query('title');

        $media = Media::with('creator')
            ->search($keyword)
            ->orderByDesc('id')
            ->paginate(10);

        return MediaResource::collection($media);
    }

    public function show(Media $media): MediaResource
    {
        return new MediaResource($media->load('creator'));
    }
}
