<?php

namespace App\Http\Requests;

use App\Enums\DocumentCategory;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\UploadedFile;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class DocumentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    protected function prepareForValidation(): void
    {
        $this->merge([
            'name' => is_string($this->input('name')) ? trim($this->input('name')) : $this->input('name'),
            'notes' => is_string($this->input('notes')) ? trim($this->input('notes')) : $this->input('notes'),
            'issuedAt' => $this->input('issuedAt') ?: null,
            'expiresAt' => $this->input('expiresAt') ?: null,
            'maintenanceVisitId' => $this->input('maintenanceVisitId') ?: null,
        ]);
    }

    /** @return array<string, array<mixed>> */
    public function rules(): array
    {
        return [
            'householdId' => ['required', 'integer', Rule::exists('household_user', 'household_id')->where('user_id', $this->user()->id)],
            'name' => ['required', 'string', 'max:150'],
            'category' => ['required', Rule::enum(DocumentCategory::class)],
            'issuedAt' => ['nullable', 'date_format:Y-m-d'],
            'expiresAt' => ['nullable', 'date_format:Y-m-d', 'after_or_equal:issuedAt'],
            'notes' => ['nullable', 'string', 'max:1000'],
            'maintenanceVisitId' => ['nullable', 'integer'],
            'targets' => ['sometimes', 'array'],
            'targets.*' => ['required', 'string', 'regex:/^(car|thing):[1-9][0-9]*$/', 'distinct'],
            'keepVisitSnapshot' => ['sometimes', 'boolean'],
            'retainedAttachmentIds' => ['sometimes', 'array'],
            'retainedAttachmentIds.*' => ['integer', 'distinct'],
            'files' => ['sometimes', 'array', 'max:20'],
            'files.*' => ['required', 'file', 'mimes:pdf,jpg,jpeg,png', 'extensions:pdf,jpg,jpeg,png', 'max:2048'],
        ];
    }

    public function messages(): array
    {
        return [
            'householdId.exists' => 'Nie masz dostępu do wybranego domu.',
            'name.required' => 'Podaj nazwę dokumentu.',
            'expiresAt.after_or_equal' => 'Data ważności nie może być wcześniejsza niż data dokumentu.',
            'files.max' => 'Możesz przesłać maksymalnie 20 plików przy jednym zapisie.',
            'files.*.mimes' => 'Dozwolone są pliki PDF, JPG i PNG.',
            'files.*.extensions' => 'Dozwolone są pliki PDF, JPG i PNG.',
            'files.*.max' => 'Każdy plik może mieć maksymalnie 2 MB.',
        ];
    }

    /** @return array<callable(Validator): void> */
    public function after(): array
    {
        return [function (Validator $validator): void {
            $files = $this->file('files', []);
            if (! is_array($files)) {
                return;
            }

            $totalSize = array_sum(array_map(
                fn (UploadedFile $file): int => $file->getSize(),
                $files,
            ));

            if ($totalSize > 6 * 1024 * 1024) {
                $validator->errors()->add('files', 'Przesyłane pliki mogą mieć łącznie maksymalnie 6 MB.');
            }
        }];
    }
}
