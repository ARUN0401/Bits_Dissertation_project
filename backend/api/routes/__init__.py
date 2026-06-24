from api.routes.auth import router as auth_router
from api.routes.products import router as products_router
from api.routes.search import router as search_router
from api.routes.recommendations import router as recommendations_router
from api.routes.chat import router as chat_router
from api.routes.cart import router as cart_router
from api.routes.orders import router as orders_router
from api.routes.analytics import router as analytics_router
from api.routes.admin import router as admin_router
from api.routes.pricing import router as pricing_router
from api.routes.seller import router as seller_router

__all__ = [
    "auth_router", "products_router", "search_router", "recommendations_router",
    "chat_router", "cart_router", "orders_router", "analytics_router",
    "admin_router", "pricing_router", "seller_router",
]
