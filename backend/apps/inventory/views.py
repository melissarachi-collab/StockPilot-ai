from django.shortcuts import render

# Create your views here.

#ajouter
from django.db.models import Sum, Count, F
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework import generics

from apps.users.permissions import IsAdminOrReadOnly
from .models import (
    Category,
    Product,
    Supplier,
    Stock,
    StockMovement,
    SupplierProduct,
    PurchaseOrder,
    PurchaseOrderItem,
)
from .serializers import (
    CategorySerializer,
    ProductSerializer,
    SupplierSerializer,
    StockSerializer,
    StockMovementSerializer,
    SupplierProductSerializer,
    PurchaseOrderSerializer,
)
from django.db import transaction
from rest_framework.exceptions import ValidationError

class CategoryListCreateView(generics.ListCreateAPIView):
    queryset = Category.objects.all().order_by("id")
    serializer_class = CategorySerializer
    permission_classes = [IsAdminOrReadOnly]


class CategoryDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = Category.objects.all()
    serializer_class = CategorySerializer
    permission_classes = [IsAdminOrReadOnly]

class ProductListCreateView(generics.ListCreateAPIView):
    queryset = Product.objects.all().order_by("id")
    serializer_class = ProductSerializer
    permission_classes = [IsAdminOrReadOnly]

    def perform_create(self, serializer):
        product = serializer.save()
        Stock.objects.create(product=product)


class ProductDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = Product.objects.all()
    serializer_class = ProductSerializer
    permission_classes = [IsAdminOrReadOnly]

    def perform_destroy(self, instance):
        from django.db.models import ProtectedError

        try:
            instance.delete()
        except ProtectedError:
            raise ValidationError(
                "Impossible de supprimer ce produit car il est utilisé "
                "dans le stock, les commandes ou les mouvements de stock."
            )

class SupplierListCreateView(generics.ListCreateAPIView):
    queryset = Supplier.objects.all().order_by("id")
    serializer_class = SupplierSerializer
    permission_classes = [IsAdminOrReadOnly]


class SupplierDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = Supplier.objects.all()
    serializer_class = SupplierSerializer
    permission_classes = [IsAdminOrReadOnly]

class StockListCreateView(generics.ListAPIView):
    queryset = Stock.objects.all().order_by("id")
    serializer_class = StockSerializer
    permission_classes = [IsAdminOrReadOnly]



class StockDetailView(generics.RetrieveAPIView):
    queryset = Stock.objects.all()
    serializer_class = StockSerializer
    permission_classes = [IsAdminOrReadOnly]


class StockMovementListCreateView(generics.ListCreateAPIView):
    queryset = StockMovement.objects.all().order_by("-id")
    serializer_class = StockMovementSerializer
    permission_classes = [IsAdminOrReadOnly]

    @transaction.atomic
    def perform_create(self, serializer):
        product = serializer.validated_data["product"]
        movement_type = serializer.validated_data["movement_type"]
        quantity = serializer.validated_data["quantity"]

        if quantity <= 0:
            raise ValidationError("La quantité doit être supérieure à zéro.")

        stock = Stock.objects.select_for_update().filter(product=product).first()

        if stock is None:
            raise ValidationError(
                "Aucune ligne de stock n'existe pour ce produit."
            )

        if movement_type == StockMovement.MovementType.IN:
            stock.quantity += quantity

        elif movement_type == StockMovement.MovementType.OUT:
            if quantity > stock.quantity:
                raise ValidationError(
                    "Stock insuffisant. Quantité disponible : "
                    f"{stock.quantity}"
                )

            stock.quantity -= quantity

        stock.save()

        serializer.save(created_by=self.request.user)

class SupplierProductListCreateView(generics.ListCreateAPIView):
    queryset = SupplierProduct.objects.all().order_by("id")
    serializer_class = SupplierProductSerializer
    permission_classes = [IsAdminOrReadOnly]


class SupplierProductDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = SupplierProduct.objects.all()
    serializer_class = SupplierProductSerializer
    permission_classes = [IsAdminOrReadOnly]

class PurchaseOrderListCreateView(generics.ListCreateAPIView):
    queryset = PurchaseOrder.objects.all().order_by("-id")
    serializer_class = PurchaseOrderSerializer
    permission_classes = [IsAdminOrReadOnly]

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)

class PurchaseOrderDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = PurchaseOrder.objects.all()
    serializer_class = PurchaseOrderSerializer
    permission_classes = [IsAdminOrReadOnly]

    def perform_destroy(self, instance):
        if instance.status != PurchaseOrder.Status.DRAFT:
            raise ValidationError(
                "Seules les commandes en brouillon peuvent être supprimées."
            )

        instance.delete()


class DashboardView(APIView):
    permission_classes = [IsAdminOrReadOnly]

    def get(self, request):

        total_products = Product.objects.count()

        total_categories = Category.objects.count()

        total_suppliers = Supplier.objects.count()

        total_stock = Stock.objects.aggregate(
            total=Sum("quantity")
        )["total"] or 0

        out_of_stock = Stock.objects.filter(
            quantity=0
        ).count()

        low_stock = Stock.objects.filter(
            quantity__gt=0,
            quantity__lte=F("minimum_quantity")
        ).count()

        pending_orders = PurchaseOrder.objects.filter(
            status=PurchaseOrder.Status.DRAFT
        ).count()

        data = {
            "total_products": total_products,
            "total_categories": total_categories,
            "total_suppliers": total_suppliers,
            "total_stock": total_stock,
            "out_of_stock": out_of_stock,
            "low_stock": low_stock,
            "pending_orders": pending_orders,
        }

        return Response(data)
