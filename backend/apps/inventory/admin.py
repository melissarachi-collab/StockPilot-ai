from django.contrib import admin
from .models import Category, Product, Supplier,Stock, SupplierProduct,PurchaseOrder,PurchaseOrderItem,StockMovement

admin.site.register(Supplier)
# Register your models here.
admin.site.register(Category)
admin.site.register(Product)
admin.site.register(Stock)
admin.site.register(SupplierProduct)
admin.site.register(PurchaseOrder)
admin.site.register(PurchaseOrderItem)
admin.site.register(StockMovement)