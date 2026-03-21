"""
Ghost OS SDK - Type definitions

Pydantic models for the Ghost OS GUI Control API.
"""

from __future__ import annotations
from typing import Any, Literal, Optional
from pydantic import BaseModel, Field


class Viewport(BaseModel):
    width: int = 1280
    height: int = 720


class SessionConfig(BaseModel):
    viewport: Viewport = Field(default_factory=Viewport)
    mode: Literal["autonomous", "step_by_step"] = "step_by_step"
    screenshot_quality: float = Field(0.8, ge=0.1, le=1.0, alias="screenshotQuality")
    auto_screenshot_after_action: bool = Field(True, alias="autoScreenshotAfterAction")
    max_actions_per_minute: int = Field(60, alias="maxActionsPerMinute")
    hitl_enabled: bool = Field(True, alias="hitlEnabled")
    ttl_ms: int = Field(1800000, alias="ttlMs")
    provider: Optional[str] = None
    task: Optional[str] = None
    max_steps: Optional[int] = Field(None, alias="maxSteps")

    model_config = {"populate_by_name": True}


class GUISession(BaseModel):
    id: str
    agent_id: str = Field(alias="agentId")
    created_at: int = Field(alias="createdAt")
    last_activity_at: int = Field(alias="lastActivityAt")
    viewport: Viewport
    status: Literal["active", "paused", "terminated"]
    mode: Literal["autonomous", "step_by_step"]
    config: SessionConfig

    model_config = {"populate_by_name": True}


class ElementBounds(BaseModel):
    x: float
    y: float
    width: float
    height: float


class ElementState(BaseModel):
    focused: bool = False
    disabled: bool = False
    checked: Optional[bool] = None
    selected: Optional[bool] = None
    expanded: Optional[bool] = None
    visible: bool = True
    interactive: bool = False


class GUIElement(BaseModel):
    id: str
    role: str
    label: str
    text: Optional[str] = None
    value: Optional[str] = None
    bounds: ElementBounds
    state: ElementState
    attributes: dict[str, str] = Field(default_factory=dict)
    children: Optional[list[GUIElement]] = None


class WindowInfo(BaseModel):
    id: str
    title: str
    app_id: str = Field(alias="appId")
    bounds: ElementBounds
    is_minimized: bool = Field(alias="isMinimized")
    is_maximized: bool = Field(alias="isMaximized")
    is_focused: bool = Field(alias="isFocused")
    z_index: int = Field(alias="zIndex")

    model_config = {"populate_by_name": True}


class ScreenState(BaseModel):
    screenshot: str
    timestamp: int
    viewport: Viewport
    cursor: dict[str, float] = Field(default_factory=lambda: {"x": 0, "y": 0})
    active_window: Optional[str] = Field(None, alias="activeWindow")
    windows: list[WindowInfo] = Field(default_factory=list)

    model_config = {"populate_by_name": True}


class ActionResult(BaseModel):
    success: bool
    action: dict[str, Any]
    screenshot: Optional[str] = None
    elements: Optional[list[GUIElement]] = None
    error: Optional[str] = None
    duration_ms: int = Field(alias="durationMs")
    timestamp: int

    model_config = {"populate_by_name": True}


class AgentLoopConfig(BaseModel):
    provider: str
    task: str
    max_steps: int = Field(20, alias="maxSteps")
    hitl_actions: Optional[list[str]] = Field(None, alias="hitlActions")
    screenshot_before_action: bool = Field(True, alias="screenshotBeforeAction")
    delay_between_steps_ms: int = Field(500, alias="delayBetweenStepsMs")

    model_config = {"populate_by_name": True}


class AgentStep(BaseModel):
    step_number: int = Field(alias="stepNumber")
    observation: ScreenState
    reasoning: Optional[str] = None
    action: dict[str, Any]
    result: ActionResult
    timestamp: int

    model_config = {"populate_by_name": True}


class AgentLoopState(BaseModel):
    session_id: str = Field(alias="sessionId")
    status: Literal["running", "paused", "completed", "failed", "awaiting_hitl"]
    current_step: int = Field(alias="currentStep")
    steps: list[AgentStep] = Field(default_factory=list)
    task: str
    started_at: int = Field(alias="startedAt")
    completed_at: Optional[int] = Field(None, alias="completedAt")
    error: Optional[str] = None

    model_config = {"populate_by_name": True}


class BridgeStatus(BaseModel):
    connected: bool
    sessions: int
