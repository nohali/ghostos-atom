"""
Ghost OS SDK - Session

High-level API for interacting with a Ghost OS GUI session.
"""

from __future__ import annotations
import asyncio
import json
import time
from typing import Any, Callable, Optional, TYPE_CHECKING

if TYPE_CHECKING:
    from ghostos.client import GhostOS

from ghostos.types import (
    GUISession,
    ScreenState,
    GUIElement,
    ActionResult,
    AgentLoopConfig,
    AgentLoopState,
    AgentStep,
)


class Session:
    """A GUI control session for interacting with Ghost OS."""

    def __init__(self, client: "GhostOS", session_data: GUISession):
        self._client = client
        self._data = session_data
        self._ws = None

    @property
    def id(self) -> str:
        return self._data.id

    @property
    def status(self) -> str:
        return self._data.status

    @property
    def data(self) -> GUISession:
        return self._data

    # ─── Observation ────────────────────────────────────────────

    def screenshot(self) -> ScreenState:
        """Capture a screenshot of the current desktop."""
        resp = self._client._get(f"/api/gui/sessions/{self.id}/screen")
        return ScreenState.model_validate(resp["screen"])

    def get_elements(self, window_id: str | None = None) -> list[GUIElement]:
        """Get the accessibility tree of GUI elements."""
        params = f"?windowId={window_id}" if window_id else ""
        resp = self._client._get(f"/api/gui/sessions/{self.id}/elements{params}")
        return [GUIElement.model_validate(e) for e in resp["elements"]]

    # ─── Mouse Actions ──────────────────────────────────────────

    def click(self, x: float, y: float) -> ActionResult:
        """Click at coordinates."""
        return self._action({"type": "click", "x": x, "y": y})

    def double_click(self, x: float, y: float) -> ActionResult:
        """Double-click at coordinates."""
        return self._action({"type": "double_click", "x": x, "y": y})

    def right_click(self, x: float, y: float) -> ActionResult:
        """Right-click at coordinates."""
        return self._action({"type": "right_click", "x": x, "y": y})

    def move_cursor(self, x: float, y: float) -> ActionResult:
        """Move cursor to coordinates."""
        return self._action({"type": "move_cursor", "x": x, "y": y})

    def drag(self, from_x: float, from_y: float, to_x: float, to_y: float) -> ActionResult:
        """Drag from one position to another."""
        return self._action({
            "type": "drag",
            "fromX": from_x, "fromY": from_y,
            "toX": to_x, "toY": to_y,
        })

    def scroll(self, x: float, y: float, delta_x: float = 0, delta_y: float = -100) -> ActionResult:
        """Scroll at coordinates."""
        return self._action({
            "type": "scroll",
            "x": x, "y": y,
            "deltaX": delta_x, "deltaY": delta_y,
        })

    # ─── Keyboard Actions ───────────────────────────────────────

    def type_text(self, text: str, clear: bool = False) -> ActionResult:
        """Type text into the focused element."""
        return self._action({"type": "type", "text": text, "clear": clear})

    def keypress(self, key: str, modifiers: list[str] | None = None) -> ActionResult:
        """Press a key with optional modifiers."""
        action: dict[str, Any] = {"type": "keypress", "key": key}
        if modifiers:
            action["modifiers"] = modifiers
        return self._action(action)

    # ─── App / Window Control ───────────────────────────────────

    def open_app(self, app_id: str) -> ActionResult:
        """Open an application by ID."""
        return self._action({"type": "open_app", "appId": app_id})

    def close_app(self, app_id: str) -> ActionResult:
        """Close an application by ID."""
        return self._action({"type": "close_app", "appId": app_id})

    def focus_window(self, window_id: str) -> ActionResult:
        """Focus a window by ID."""
        return self._action({"type": "focus_window", "windowId": window_id})

    # ─── Utility ────────────────────────────────────────────────

    def wait(self, ms: int) -> ActionResult:
        """Wait for a duration (ms)."""
        return self._action({"type": "wait", "ms": ms})

    def action(self, action: dict[str, Any]) -> ActionResult:
        """Execute a raw action."""
        return self._action(action)

    def batch(self, actions: list[dict[str, Any]]) -> list[ActionResult]:
        """Execute multiple actions in sequence."""
        resp = self._client._post(
            f"/api/gui/sessions/{self.id}/batch",
            {"actions": actions},
        )
        return [ActionResult.model_validate(r) for r in resp["results"]]

    # ─── Agent Loop ─────────────────────────────────────────────

    def start_agent(
        self,
        provider: str,
        task: str,
        max_steps: int = 20,
        delay_between_steps_ms: int = 500,
        hitl_actions: list[str] | None = None,
    ) -> AgentLoopState:
        """Start an autonomous agent loop."""
        config = {
            "provider": provider,
            "task": task,
            "maxSteps": max_steps,
            "delayBetweenStepsMs": delay_between_steps_ms,
            "screenshotBeforeAction": True,
        }
        if hitl_actions:
            config["hitlActions"] = hitl_actions
        resp = self._client._post(
            f"/api/gui/sessions/{self.id}/agent/start", config
        )
        return AgentLoopState.model_validate(resp["state"])

    def stop_agent(self) -> None:
        """Stop the running agent loop."""
        self._client._post(f"/api/gui/sessions/{self.id}/agent/stop", {})

    def pause_agent(self) -> None:
        """Pause the running agent loop."""
        self._client._post(f"/api/gui/sessions/{self.id}/agent/pause", {})

    def resume_agent(self) -> None:
        """Resume a paused agent loop."""
        self._client._post(f"/api/gui/sessions/{self.id}/agent/resume", {})

    def get_agent_state(self) -> AgentLoopState:
        """Get current agent loop state."""
        resp = self._client._get(f"/api/gui/sessions/{self.id}/agent/state")
        return AgentLoopState.model_validate(resp["state"])

    def run_agent(
        self,
        provider: str,
        task: str,
        max_steps: int = 20,
        on_step: Callable[[AgentStep], None] | None = None,
        poll_interval: float = 2.0,
    ) -> AgentLoopState:
        """Run a full autonomous agent task and wait for completion."""
        state = self.start_agent(provider=provider, task=task, max_steps=max_steps)
        seen_steps = 0

        while state.status in ("running", "paused", "awaiting_hitl"):
            time.sleep(poll_interval)
            state = self.get_agent_state()

            if on_step and len(state.steps) > seen_steps:
                for step in state.steps[seen_steps:]:
                    on_step(step)
                seen_steps = len(state.steps)

        return state

    # ─── HITL ───────────────────────────────────────────────────

    def approve_hitl(self) -> None:
        """Approve a HITL gate request."""
        self._client._post(f"/api/gui/sessions/{self.id}/hitl/approve", {})

    def reject_hitl(self, reason: str | None = None) -> None:
        """Reject a HITL gate request."""
        self._client._post(
            f"/api/gui/sessions/{self.id}/hitl/reject",
            {"reason": reason},
        )

    # ─── Lifecycle ──────────────────────────────────────────────

    def terminate(self) -> None:
        """Terminate the session and clean up."""
        self._client._delete(f"/api/gui/sessions/{self.id}")

    def refresh(self) -> GUISession:
        """Refresh session data from server."""
        resp = self._client._get(f"/api/gui/sessions/{self.id}")
        self._data = GUISession.model_validate(resp["session"])
        return self._data

    # ─── Context Manager ────────────────────────────────────────

    def __enter__(self) -> "Session":
        return self

    def __exit__(self, *args: Any) -> None:
        self.terminate()

    # ─── Internal ───────────────────────────────────────────────

    def _action(self, action: dict[str, Any]) -> ActionResult:
        resp = self._client._post(
            f"/api/gui/sessions/{self.id}/action",
            {"action": action},
        )
        return ActionResult.model_validate(resp["result"])
