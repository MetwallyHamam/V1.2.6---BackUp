from pydantic import TypeAdapter, ValidationError

from app.core.exceptions import ConflictError
from app.modules.tickets.models import SupportAssistantPreference
from app.modules.tickets.schemas import (
    SupportAssistantCustomTab,
    SupportAssistantPreferenceRead,
    SupportAssistantPreferenceUpdate,
    SupportAssistantWorkspaceState,
)


def read_assistant_preferences(
    preference: SupportAssistantPreference | None,
) -> tuple[SupportAssistantPreferenceRead, list[str]]:
    if preference is None:
        return SupportAssistantPreferenceRead(), []

    values: dict[str, object] = {"revision": preference.updated_at.isoformat()}
    recovered: list[str] = []
    for field, stored, adapter in (
        ("pinned_ticket_ids", preference.pinned_ticket_ids_json or "[]", TypeAdapter(list[int])),
        ("workspace_state", preference.workspace_state_json or "{}", TypeAdapter(SupportAssistantWorkspaceState)),
        ("custom_tabs", preference.custom_tabs_json or "[]", TypeAdapter(list[SupportAssistantCustomTab])),
    ):
        try:
            values[field] = adapter.validate_json(stored)
        except ValidationError:
            recovered.append(field)
    try:
        result = SupportAssistantPreferenceRead.model_validate({**values, "default_tab": preference.default_tab})
        if not result.default_tab.startswith("custom:") or any(
            f"custom:{tab.id}" == result.default_tab for tab in result.custom_tabs
        ):
            return result, recovered
    except ValidationError:
        pass
    return SupportAssistantPreferenceRead.model_validate(values), [*recovered, "default_tab"]


def merge_assistant_preferences(
    proposed: SupportAssistantPreferenceUpdate, current: SupportAssistantPreferenceRead,
) -> SupportAssistantPreferenceUpdate:
    conflict = ConflictError(
        "ASSISTANT_PREFERENCES_CHANGED",
        "Assistant preferences changed in another window. Reload the settings and try again.",
    )
    if proposed.base_preferences is None or proposed.base_preferences.revision != proposed.expected_revision:
        raise conflict

    def merge(base: dict[str, object], new: dict[str, object], live: dict[str, object]) -> dict[str, object]:
        result = live.copy()
        for field, value in new.items():
            if value == base[field]:
                continue
            if live[field] != base[field] and live[field] != value:
                raise conflict
            result[field] = value
        return result

    baseline = proposed.base_preferences
    noneditable = {"revision", "workspace_state", "expected_revision", "base_preferences"}
    result = merge(
        baseline.model_dump(exclude=noneditable),
        proposed.model_dump(exclude=noneditable),
        current.model_dump(exclude=noneditable),
    )
    result["workspace_state"] = merge(
        baseline.workspace_state.model_dump(),
        proposed.workspace_state.model_dump(),
        current.workspace_state.model_dump(),
    )
    try:
        return SupportAssistantPreferenceUpdate.model_validate(result)
    except ValidationError as exc:
        raise conflict from exc
