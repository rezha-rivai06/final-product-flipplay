<?php

namespace App\Services;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class MediaStorageService
{
    public function prepareMediaPayload(Request $request, array $validatedData, ?string $existingFilePath = null): array
    {
        if (! $request->hasFile('file_path')) {
            return $validatedData;
        }

        $this->deleteFile($existingFilePath);
        //1
        $validatedData['file_path'] = $request->file('file_path')->store('media', 'public');

        return $validatedData;
    }

    public function deleteFile(?string $filePath): void
    {
        if ($filePath) {
            Storage::disk('public')->delete($filePath);
        }
    }
}
