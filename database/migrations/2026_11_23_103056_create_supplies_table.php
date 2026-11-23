<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('supplies', function (Blueprint $table) {
            $table->id();
            $table->foreignId('household_id')->constrained()->cascadeOnDelete();
            $table->string('name', 150);
            $table->string('normalized_name', 150);
            $table->string('category', 32);
            $table->decimal('quantity', 12, 2)->default(0);
            $table->string('unit', 16);
            $table->decimal('minimum_quantity', 12, 2)->default(0);
            $table->string('location', 150)->nullable();
            $table->text('notes')->nullable();
            $table->unsignedBigInteger('stock_version')->default(0);
            $table->timestamps();

            $table->unique(['household_id', 'normalized_name', 'unit']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('supplies');
    }
};
