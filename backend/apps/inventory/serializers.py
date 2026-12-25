from rest_framework import serializers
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

from django.db import transaction
class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ["id", "name", "description", "created_at", "updated_at"]
        read_only_fields = ["id", "created_at", "updated_at"]

class ProductSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(
        source="category.name",
        read_only=True
    )

    class Meta:
        model = Product
        fields = [
            "id",
            "name",
            "description",
            "composition",
            "category",
            "category_name",
        ]
        read_only_fields = ["id", "category_name"]

class SupplierSerializer(serializers.ModelSerializer):
    class Meta:
        model = Supplier
        fields = [
            "id",
            "name",
            "email",
            "phone",
            "address",
        ]
        read_only_fields = ["id"]

class StockSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(
        source="product.name",
        read_only=True
    )

    class Meta:
        model = Stock
        fields = [
            "id",
            "product",
            "product_name",
            "quantity",
            "minimum_quantity",
            "updated_at",
        ]
        read_only_fields = ["id", "updated_at", "product_name"]

class StockMovementSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(
        source="product.name",
        read_only=True
    )

    created_by_username = serializers.CharField(
        source="created_by.username",
        read_only=True
    )
    def validate_quantity(self, value):
        if value <= 0:
            raise serializers.ValidationError(
                "La quantité doit être supérieure à zéro."
            )
        return value

    class Meta:
        model = StockMovement
        fields = [
            "id",
            "product",
            "product_name",
            "movement_type",
            "quantity",
            "created_by",
            "created_by_username",
            "created_at",
        ]
        read_only_fields = [
            "id",
            "created_by",
            "created_by_username",
            "created_at",
        ]

class SupplierProductSerializer(serializers.ModelSerializer):
    supplier_name = serializers.CharField(
        source="supplier.name",
        read_only=True
    )

    product_name = serializers.CharField(
        source="product.name",
        read_only=True
    )

    class Meta:
        model = SupplierProduct
        fields = [
            "id",
            "supplier",
            "supplier_name",
            "product",
            "product_name",
            "purchase_price",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "id",
            "supplier_name",
            "product_name",
            "created_at",
            "updated_at",
        ]

class PurchaseOrderItemSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(
        source="product.name",
        read_only=True
    )

    def validate_quantity(self, value):
        if value <= 0:
            raise serializers.ValidationError(
                "La quantité doit être supérieure à zéro."
            )
        return value
    
    class Meta:
        model = PurchaseOrderItem
        fields = [
            "id",
            "product",
            "product_name",
            "quantity",
            "unit_price",
            "created_at",
        ]
        read_only_fields = ["id","product_name", "unit_price","created_at",]

class PurchaseOrderSerializer(serializers.ModelSerializer):
    supplier_name = serializers.CharField(
        source="supplier.name",
        read_only=True
    )

    created_by_username = serializers.CharField(
        source="created_by.username",
        read_only=True
    )

    items = PurchaseOrderItemSerializer(many=True)

    class Meta:
        model = PurchaseOrder
        fields = [
            "id",
            "supplier",
            "supplier_name",
            "status",
            "items",
            "created_by",
            "created_by_username",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "id",
            "created_by",
            "created_by_username",
            "created_at",
            "updated_at",
        ]


    def validate_items(self, value):
        if not value:
            raise serializers.ValidationError(
                "Une commande doit contenir au moins un produit."
            )
        return value 


    
    def validate_status(self, value):
        # Une nouvelle commande doit commencer en DRAFT
        if self.instance is None:
            if value != PurchaseOrder.Status.DRAFT:
                raise serializers.ValidationError(
                    "Une nouvelle commande doit être créée en brouillon."
                )
            return value

        current_status = self.instance.status

        allowed_transitions = {
            PurchaseOrder.Status.DRAFT: [
                PurchaseOrder.Status.CONFIRMED,
                PurchaseOrder.Status.CANCELLED,
            ],
            PurchaseOrder.Status.CONFIRMED: [
                PurchaseOrder.Status.SENT,
                PurchaseOrder.Status.CANCELLED,
            ],
            PurchaseOrder.Status.SENT: [],
            PurchaseOrder.Status.CANCELLED: [],
        }

        if value != current_status and value not in allowed_transitions[current_status]:
            raise serializers.ValidationError(
                f"Transition impossible : {current_status} vers {value}."
            )

        return value

    
    def validate(self, attrs):
        if self.instance:
            current_status = self.instance.status

            # Une commande envoyée ou annulée est clôturée
            if current_status in [
                PurchaseOrder.Status.SENT,
                PurchaseOrder.Status.CANCELLED,
            ]:
                raise serializers.ValidationError(
                    "Cette commande est clôturée et ne peut plus être modifiée."
                )

            # Une commande confirmée ne peut plus avoir ses articles modifiés
            if current_status == PurchaseOrder.Status.CONFIRMED:
                if "items" in attrs or "supplier" in attrs:
                    raise serializers.ValidationError(
                        "Une commande confirmée ne peut plus avoir ses articles modifiés."
                    )

            # Si le fournisseur change, les articles doivent être renvoyés
            if "supplier" in attrs and "items" not in attrs:
                raise serializers.ValidationError(
                    "Vous devez renvoyer les articles lors du changement de fournisseur."
                )

        return attrs


    
    def create(self, validated_data):
        items_data = validated_data.pop("items")

        with transaction.atomic():
            purchase_order = PurchaseOrder.objects.create(**validated_data)

            for item_data in items_data:
                try:
                    supplier_product = SupplierProduct.objects.get(
                        supplier=purchase_order.supplier,
                        product=item_data["product"]
                    )
                except SupplierProduct.DoesNotExist:
                    raise serializers.ValidationError(
                        "Ce produit n'est pas associé à ce fournisseur."
                    )

                PurchaseOrderItem.objects.create(
                    purchase_order=purchase_order,
                    product=item_data["product"],
                    quantity=item_data["quantity"],
                    unit_price=supplier_product.purchase_price
                )

        return purchase_order

    
    
    def update(self, instance, validated_data):
        items_data = validated_data.pop("items", None)

        with transaction.atomic():

            # Mettre à jour les champs reçus
            for attr, value in validated_data.items():
                setattr(instance, attr, value)

            instance.save()

            # Modifier les articles uniquement si on les reçoit
            if items_data is not None:

                # Supprimer les anciens articles
                instance.items.all().delete()

                # Créer les nouveaux articles
                for item_data in items_data:
                    try:
                        supplier_product = SupplierProduct.objects.get(
                            supplier=instance.supplier,
                            product=item_data["product"]
                        )
                    except SupplierProduct.DoesNotExist:
                        raise serializers.ValidationError(
                            "Ce produit n'est pas associé à ce fournisseur."
                        )

                    PurchaseOrderItem.objects.create(
                        purchase_order=instance,
                        product=item_data["product"],
                        quantity=item_data["quantity"],
                        unit_price=supplier_product.purchase_price
                    )

        return instance

        return instance
