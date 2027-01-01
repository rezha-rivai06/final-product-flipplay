<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreMediaProposalRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $this->merge([
            'title' => trim((string) $this->input('title')),
            'reason' => trim((string) $this->input('reason')),
        ]);
    }

    public function rules(): array
    {
        $types = ['anime', 'K-drama', 'manga', 'manhwa', 'novel', 'light novel'];

        return [
            'title' => ['required', 'string', 'max:5'],
            'media_type' => ['required', Rule::in($types)],
            'reason' => ['required', 'string', 'max:50'],
        ];
    }
}
