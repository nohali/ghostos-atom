"""
Ghost OS SDK - Client

Main entry point for the Ghost OS Python SDK.
"""

from __future__ import annotations
from typing import Any, Optional

import httpx

from ghostos.session import Session
from ghostos.types import (
    GUISession,
    SessionConfig,
    BridgeStatus,
    Viewport,
)


class GhostOSError(Exception):
    """Error from the Ghost OS API."""

    def __init__(self, message: str, status_code: int = 0):
        super().__init__(message)
        self.status_code = status_code


class GhostOS:
    """
    Main entry point for the Ghost OS Python SDK.

    Example::

        from ghostos import GhostOS

        ghost = GhostOS(api_key="your-key", base_url="http://localhost:3000")
        session = ghost.create_session()

        # Observe
        screen = session.screenshot()
        elements = session.get_elements()

        # Act
        session.click(500, 300)
        session.type_text("Hello Ghost OS")
        session.open_app("notes")

        # Autonomous agent
        result = session.run_agent(
            provider="claude",
            task="Open Notes and write a memo",
            max_steps=20,
            on_step=lambda step: print(f"Step {step.step_number}: {step.reasoning}"),
        )

        session.terminate()
    """

    def __init__(
        self,
        api_key: str,
        base_url: str = "http://localhost:3000",
        timeout: float = 30.0,
    ):
        self._base_url = base_url.rstrip("/")
        self._api_key = api_key
        self._client = httpx.Client(
            base_url=self._base_url,
            headers={"Authorization": f"Bearer {api_key}"},
            timeout=timeout,
        )

    # ─── Session Management ─────────────────────────────────────

    def create_session(
        self,
        agent_id: str = "python-sdk",
        viewport: tuple[int, int] = (1280, 720),
        mode: str = "step_by_step",
        **kwargs: Any,
    ) -> Session:
        """
        Create a new GUI control session.

        Args:
            agent_id: Identifier for the AI agent.
            viewport: (width, height) tuple for the viewport.
            mode: "step_by_step" or "autonomous".
            **kwargs: Additional session config options.

        Returns:
            A Session instance.
        """
        config = {
            "viewport": {"width": viewport[0], "height": viewport[1]},
            "mode": mode,
            **kwargs,
        }
        resp = self._post("/api/gui/sessions", {
            "agentId": agent_id,
            "config": config,
        })
        session_data = GUISession.model_validate(resp["session"])
        return Session(self, session_data)

    def get_session(self, session_id: str) -> Session:
        """Reconnect to an existing session by ID."""
        resp = self._get(f"/api/gui/sessions/{session_id}")
        session_data = GUISession.model_validate(resp["session"])
        return Session(self, session_data)

    def list_sessions(self) -> list[GUISession]:
        """List all active sessions."""
        resp = self._get("/api/gui/sessions")
        return [GUISession.model_validate(s) for s in resp["sessions"]]

    # ─── Bridge Status ──────────────────────────────────────────

    def get_bridge_status(self) -> BridgeStatus:
        """Check if the browser-side bridge is connected."""
        resp = self._get("/api/gui/bridge/status")
        return BridgeStatus.model_validate(resp)

    # ─── Health ─────────────────────────────────────────────────

    def health(self) -> dict[str, str]:
        """Health check."""
        return self._get("/api/health")

    # ─── HTTP Helpers ───────────────────────────────────────────

    def _get(self, path: str) -> dict[str, Any]:
        resp = self._client.get(path)
        return self._handle_response(resp)

    def _post(self, path: str, body: dict[str, Any]) -> dict[str, Any]:
        resp = self._client.post(path, json=body)
        return self._handle_response(resp)

    def _delete(self, path: str) -> dict[str, Any]:
        resp = self._client.delete(path)
        return self._handle_response(resp)

    def _handle_response(self, resp: httpx.Response) -> dict[str, Any]:
        data = resp.json()
        if resp.status_code >= 400:
            message = data.get("error") or data.get("message") or "Request failed"
            raise GhostOSError(message, resp.status_code)
        return data

    # ─── Context Manager ────────────────────────────────────────

    def __enter__(self) -> "GhostOS":
        return self

    def __exit__(self, *args: Any) -> None:
        self._client.close()

    def close(self) -> None:
        """Close the HTTP client."""
        self._client.close()
