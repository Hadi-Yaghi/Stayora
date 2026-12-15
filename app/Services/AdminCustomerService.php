<?php

namespace App\Services;

use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;

class AdminCustomerService
{
    public function getCustomers(
        array $filters = []
    ): LengthAwarePaginator
    {
        $query = $this->customerQuery();

        if (!empty($filters['search'])) {

            $search = '%' . $filters['search'] . '%';

            $query->where(function (Builder $query) use ($search) {

                $query->where('full_name', 'like', $search)
                    ->orWhere('email', 'like', $search)
                    ->orWhere('phone', 'like', $search);

            });
        }

        if (!empty($filters['verification_status'])) {

            if ($filters['verification_status'] === 'verified') {

                $query->whereNotNull('email_verified_at');

            } elseif (
                $filters['verification_status'] === 'unverified'
            ) {

                $query->whereNull('email_verified_at');
            }
        }

        $sortBy = $filters['sort_by'] ?? 'created_at';

        $sortDirection = $filters['sort_direction'] ?? 'desc';

        $perPage = (int) ($filters['per_page'] ?? 20);

        $page = (int) ($filters['page'] ?? 1);

        return $query
            ->orderBy($sortBy, $sortDirection)
            ->orderByDesc('users.id')
            ->paginate($perPage, ['*'], 'page', $page);
    }

    public function getCustomer(int $id): User
    {
        return $this->customerQuery()
            ->with([
                'bookings' => function (Builder $query) {

                    $query->with(['room', 'payment'])
                        ->orderByDesc('created_at')
                        ->orderByDesc('id');

                }
            ])
            ->findOrFail($id);
    }

    private function customerQuery(): Builder
    {
        return User::query()

            ->select('users.*')

            ->where('users.role', 'customer')

            ->withCount([

                'bookings',

                'bookings as pending_bookings_count' =>
                    function (Builder $query) {

                        $query->where('status', 'pending');
                    },

                'bookings as confirmed_bookings_count' =>
                    function (Builder $query) {

                        $query->where('status', 'confirmed');
                    },

                'bookings as completed_bookings_count' =>
                    function (Builder $query) {

                        $query->where('status', 'completed');
                    },

                'bookings as cancelled_bookings_count' =>
                    function (Builder $query) {

                        $query->where('status', 'cancelled');
                    }

            ])

            ->withMax(
                'bookings as last_booking_at',
                'created_at'
            )

            ->selectSub(

                DB::table('payments')

                    ->join(
                        'bookings',
                        'payments.booking_id',
                        '=',
                        'bookings.id'
                    )

                    ->whereColumn(
                        'bookings.user_id',
                        'users.id'
                    )

                    ->where('payments.status', 'paid')

                    ->whereIn('bookings.status', [
                        'confirmed',
                        'completed'
                    ])

                    ->selectRaw(
                        'COALESCE(SUM(payments.amount), 0)'
                    ),

                'total_spent'
            );
    }
}
