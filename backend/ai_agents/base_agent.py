"""Base agent class for all AI agents in the system."""

import time
from abc import ABC, abstractmethod
from typing import Any, Dict, Optional

from loguru import logger
from sqlalchemy.orm import Session

from core.config import settings


class BaseAgent(ABC):
    """Abstract base class providing common agent infrastructure."""

    def __init__(self, name: str, description: str):
        self.name = name
        self.description = description
        self.execution_count = 0
        self.total_execution_time = 0.0

    async def execute(self, **kwargs) -> Dict[str, Any]:
        start_time = time.time()
        self.execution_count += 1
        db: Optional[Session] = kwargs.get("db")

        logger.info(f"[{self.name}] Starting execution #{self.execution_count}")
        try:
            result = await self._run(**kwargs)
            execution_time = (time.time() - start_time) * 1000
            self.total_execution_time += execution_time
            result["agent_name"] = self.name
            result["execution_time_ms"] = round(execution_time, 2)

            # Log to database
            if db:
                await self._log_execution(db, result, execution_time, status="success")

            logger.info(f"[{self.name}] Completed in {execution_time:.1f}ms")
            return result

        except Exception as e:
            execution_time = (time.time() - start_time) * 1000
            logger.error(f"[{self.name}] Failed: {e}")
            if db:
                await self._log_execution(db, {}, execution_time, status="error", error=str(e))
            return self._error_response(str(e))

    @abstractmethod
    async def _run(self, **kwargs) -> Dict[str, Any]:
        pass

    def _error_response(self, error: str) -> Dict[str, Any]:
        return {
            "agent_name": self.name,
            "status": "error",
            "error": error,
            "results": [],
        }

    async def _log_execution(
        self,
        db: Session,
        result: dict,
        execution_time: float,
        status: str = "success",
        error: str = None,
    ):
        try:
            from models.analytics import AIAgentLog
            log = AIAgentLog(
                agent_name=self.name,
                execution_time_ms=execution_time,
                confidence_score=result.get("confidence_score", 0.0),
                status=status,
                error_message=error,
            )
            db.add(log)
            db.commit()
        except Exception:
            pass
