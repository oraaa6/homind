<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        DB::table('cars')->whereNull('household_id')->delete();

        Schema::table('cars', function (Blueprint $table) {
            $table->dropForeign(['user_id']);
            $table->dropForeign(['household_id']);
            $table->dropIndex(['user_id', 'created_at']);
            $table->dropIndex(['household_id', 'user_id']);
            $table->dropColumn('user_id');
        });

        Schema::table('cars', function (Blueprint $table) {
            $table->unsignedBigInteger('household_id')->nullable(false)->change();
            $table->foreign('household_id')->references('id')->on('households')->cascadeOnDelete();
        });
    }

    public function down(): void
    {
        throw new LogicException('Nie można przywrócić usuniętych powiązań samochodów z użytkownikami.');
    }
};
