"""
Ghost OS SDK - AI GUI Control API

Python SDK for controlling Ghost OS programmatically via AI agents.

Example:
    >>> from ghostos import GhostOS
    >>> ghost = GhostOS(api_key="your-key", base_url="http://localhost:3000")
    >>> session = ghost.create_session()
    >>> screen = session.screenshot()
    >>> session.click(500, 300)
    >>> session.type_text("Hello Ghost OS")
    >>> session.terminate()
"""

from ghostos.client import GhostOS, GhostOSError
from ghostos.session import Session
from ghostos.types import (
    GUISession,
    SessionConfig,
    ScreenState,
    GUIElement,
    ElementBounds,
    ElementState,
    WindowInfo,
    Viewport,
    ActionResult,
    AgentLoopConfig,
    AgentLoopState,
    AgentStep,
    BridgeStatus,
)

__version__ = "0.1.0"
__all__ = [
    "GhostOS",
    "GhostOSError",
    "Session",
    "GUISession",
    "SessionConfig",
    "ScreenState",
    "GUIElement",
    "ElementBounds",
    "ElementState",
    "WindowInfo",
    "Viewport",
    "ActionResult",
    "AgentLoopConfig",
    "AgentLoopState",
    "AgentStep",
    "BridgeStatus",
]
