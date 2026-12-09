from collections.abc import Callable
from dataclasses import asdict

from app.domain.events import DomainEvent
from app.domain.ports import EventBusPort
from app.infrastructure.logging import get_logger

EventHandler = Callable[[DomainEvent], None]


class InMemoryEventBus(EventBusPort):
    def __init__(self) -> None:
        self._logger = get_logger("informia.events")
        self._handlers: dict[type[DomainEvent], list[EventHandler]] = {}

    def subscribe(self, event_type: type[DomainEvent], handler: EventHandler) -> None:
        self._handlers.setdefault(event_type, []).append(handler)

    def publish(self, event: DomainEvent) -> None:
        self._logger.info(
            f"Domain event emitted: {type(event).__name__}",
            extra={"context": {"event": asdict(event)}},
        )
        for handler in self._handlers.get(type(event), ()):
            handler(event)
