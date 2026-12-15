<?php

namespace App\Http\Controllers;

use App\Http\Requests\AdminCustomerFilterRequest;
use App\Http\Resources\AdminCustomerResource;
use App\Services\AdminCustomerService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdminCustomerController extends Controller
{
    public function __construct(
        private AdminCustomerService $customerService
    )
    {
    }

    public function index(
        AdminCustomerFilterRequest $request
    ): JsonResponse
    {
        $customers = $this->customerService
            ->getCustomers($request->validated());

        return response()->json([

            'customers' => AdminCustomerResource::collection(
                $customers->getCollection()
            )->resolve($request),

            'pagination' => [

                'current_page' => $customers->currentPage(),

                'last_page' => $customers->lastPage(),

                'per_page' => $customers->perPage(),

                'total' => $customers->total(),

                'from' => $customers->firstItem(),

                'to' => $customers->lastItem(),

                'has_more_pages' => $customers->hasMorePages()

            ]

        ], 200);
    }

    public function show(
        Request $request,
        int $id
    ): JsonResponse
    {
        $customer = $this->customerService
            ->getCustomer($id);

        return response()->json([

            'customer' => (new AdminCustomerResource($customer))
                ->resolve($request)

        ], 200);
    }
}
