from django.urls import path
from .views import (
    DashboardView,
    CategoryListCreateView,
    CategoryDetailView,
    ProductListCreateView,
    ProductDetailView,
    SupplierListCreateView,
    SupplierDetailView,
    StockListCreateView,
    StockDetailView,
    StockMovementListCreateView,
    SupplierProductListCreateView,
    SupplierProductDetailView,
    PurchaseOrderListCreateView,
    PurchaseOrderDetailView,
)

urlpatterns = [
    # Dashboard
    path("dashboard/", DashboardView.as_view(), name="dashboard"),
    # Categories
    path("categories/", CategoryListCreateView.as_view(), name="category-list-create"),
    path("categories/<int:pk>/", CategoryDetailView.as_view(), name="category-detail"),

    # Products
    path("products/", ProductListCreateView.as_view(), name="product-list-create"),
    path("products/<int:pk>/", ProductDetailView.as_view(), name="product-detail"),
    
    # Suppliers
    path("suppliers/", SupplierListCreateView.as_view(), name="supplier-list-create"),
    path("suppliers/<int:pk>/", SupplierDetailView.as_view(), name="supplier-detail"),

    # Stocks
    path("stocks/", StockListCreateView.as_view(), name="stock-list-create"),
    path("stocks/<int:pk>/", StockDetailView.as_view(), name="stock-detail"),

    # Stock Movements
    path(
        "stock-movements/",
        StockMovementListCreateView.as_view(),
        name="stock-movement-list-create"
    ),

    # Supplier Products
    path(
        "supplier-products/",
        SupplierProductListCreateView.as_view(),
        name="supplier-product-list-create"
    ),
    path(
        "supplier-products/<int:pk>/",
        SupplierProductDetailView.as_view(),
        name="supplier-product-detail"
    ),

    # Purchase Orders
    path("purchase-orders/", PurchaseOrderListCreateView.as_view(), name="purchase-order-list-create"),
    path("purchase-orders/<int:pk>/", PurchaseOrderDetailView.as_view(), name="purchase-order-detail"),
]