<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('household_user', function (Blueprint $table) {
            $table->string('role', 20)->default('member');
        });

        DB::table('households')->orderBy('id')->select('id')->chunkById(100, function ($households): void {
            foreach ($households as $household) {
                $ownerId = DB::table('household_user')
                    ->where('household_id', $household->id)
                    ->orderBy('created_at')->orderBy('user_id')->value('user_id');

                if ($ownerId !== null) {
                    DB::table('household_user')->where('household_id', $household->id)
                        ->where('user_id', $ownerId)->update(['role' => 'owner']);
                }
            }
        });

        Schema::create('household_invitations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('household_id')->constrained()->cascadeOnDelete();
            $table->string('email');
            $table->string('token_hash', 64)->unique();
            $table->foreignId('invited_by')->nullable()->constrained('users')->nullOnDelete();
            $table->string('status', 20)->default('pending');
            $table->timestamp('expires_at');
            $table->timestamp('accepted_at')->nullable();
            $table->timestamps();

            $table->unique(['household_id', 'email']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('household_invitations');
        Schema::table('household_user', function (Blueprint $table) {
            $table->dropColumn('role');
        });
    }
};
