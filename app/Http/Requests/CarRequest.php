<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class CarRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    protected function prepareForValidation(): void
    {
        foreach (['name', 'brand', 'model', 'registration', 'vin'] as $field) {
            if (is_string($this->input($field))) {
                $this->merge([$field => trim($this->input($field))]);
            }
        }
    }

    /** @return array<string, array<mixed>> */
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:150'],
            'brand' => ['required', 'string', 'max:100'],
            'model' => ['required', 'string', 'max:100'],
            'year' => ['required', 'integer', 'between:1900,'.(now()->year + 1)],
            'registration' => ['required', 'string', 'max:30'],
            'vin' => ['nullable', 'string', 'max:17'],
            'mileage' => ['nullable', 'integer', 'min:0'],
            'documentIds' => ['sometimes', 'array'],
            'documentIds.*' => ['integer', 'distinct'],
        ];
    }

    public function messages(): array
    {
        return [
            'brand.required' => 'Podaj markę samochodu.',
            'model.required' => 'Podaj model samochodu.',
            'year.required' => 'Podaj rocznik samochodu.',
            'year.between' => 'Podaj rocznik od 1900 do '.(now()->year + 1).'.',
            'registration.required' => 'Podaj numer rejestracyjny samochodu.',
        ];
    }
}
