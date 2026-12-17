import { Check, FlagOutlined, SearchOutlined } from "@mui/icons-material";
import { alpha, Box, Chip, IconButton, InputAdornment, MenuItem, Stack, TextField, Tooltip, Typography } from "@mui/material";
import type { Theme } from "@mui/material/styles";
import { useEffect, useState, type ReactNode } from "react";

const colors = {
  neutral: { label: "Slate", light: "#475569", dark: "#a7b8cb" },
  ocean: { label: "Ocean", light: "#1769aa", dark: "#83c6ff" },
  mint: { label: "Mint", light: "#0f766e", dark: "#6ee7c6" },
  sun: { label: "Amber", light: "#a15a00", dark: "#ffd17c" },
  rose: { label: "Rose", light: "#b0315b", dark: "#fda6c4" },
  lavender: { label: "Lavender", light: "#7044ab", dark: "#c6a6ff" },
} as const;

const priorities = {
  low: { label: "Low", tone: "default" },
  normal: { label: "Normal", tone: "default" },
  high: { label: "High", tone: "warning" },
  urgent: { label: "Urgent", tone: "error" },
} as const;

export type PersonalColor = keyof typeof colors;
export type PersonalPriority = keyof typeof priorities;
type Appearance = { color: PersonalColor; priority: PersonalPriority };

export function cardStyle(color: PersonalColor | undefined, theme: Theme) {
  const dark = theme.palette.mode === "dark";
  const accent = (colors[color ?? "neutral"] ?? colors.neutral)[dark ? "dark" : "light"];
  return {
    px: 2,
    py: 1.75,
    height: "100%",
    borderRadius: 3,
    borderColor: alpha(accent, dark ? 0.42 : 0.26),
    borderInlineStart: "4px solid",
    borderInlineStartColor: accent,
    background: `linear-gradient(150deg, ${alpha(accent, dark ? 0.16 : 0.09)}, transparent 85%)`,
    backgroundColor: theme.palette.background.paper,
    boxShadow: `0 3px 12px ${alpha(theme.palette.common.black, dark ? 0.20 : 0.05)}`,
    "--personal-accent": accent,
    "--personal-accent-wash": alpha(accent, dark ? 0.20 : 0.12),
  };
}

export function PersonalCardIcon({ children }: { children: ReactNode }) {
  return <Box sx={{
    width: 36, height: 36, borderRadius: 2, flexShrink: 0, display: "grid", placeItems: "center",
    color: "var(--personal-accent)", bgcolor: "var(--personal-accent-wash)", "& svg": { fontSize: 19 },
  }}>{children}</Box>;
}

export function PriorityChip({ value }: { value?: PersonalPriority }) {
  const priority = priorities[value ?? "normal"] ?? priorities.normal;
  return <Chip size="small" variant="outlined" icon={<FlagOutlined />} label={priority.label} color={priority.tone} />;
}

export function CardAppearanceFields({ value, onChange }: {
  value: Appearance;
  onChange: (value: Appearance) => void;
}) {
  return (
    <Stack direction={{ xs: "column", sm: "row" }} gap={2} alignItems={{ sm: "center" }}>
      <Stack gap={0.5} sx={{ flexGrow: 1 }}>
        <Typography variant="caption" fontWeight={700} color="text.secondary">Color</Typography>
        <Stack role="group" aria-label="Card color" direction="row" gap={0.75} flexWrap="wrap">
          {(Object.keys(colors) as PersonalColor[]).map((color) => {
            const palette = colors[color];
            const selected = value.color === color;
            return (
              <Tooltip title={palette.label} key={color}>
                <IconButton aria-label={palette.label + " color"} aria-pressed={selected} size="small"
                  onClick={() => onChange({ ...value, color })}
                  sx={(theme) => ({
                    color: "#fff", width: 29, height: 29, p: 0,
                    bgcolor: palette.light, "&:hover": { bgcolor: palette.light, opacity: 0.85 },
                    outline: selected ? "2px solid" : "none",
                    outlineColor: theme.palette.text.primary,
                    outlineOffset: 2,
                    "&.Mui-focusVisible": { outline: "2px solid", outlineOffset: 2 },
                  })}
                >{selected && <Check sx={{ fontSize: 17 }} />}</IconButton>
              </Tooltip>
            );
          })}
        </Stack>
      </Stack>
      <TextField select size="small" label="Priority" value={value.priority}
        onChange={(event) => onChange({ ...value, priority: event.target.value as PersonalPriority })}
        sx={{ minWidth: 125 }}
      >
        {(Object.keys(priorities) as PersonalPriority[]).map((priority) => (
          <MenuItem value={priority} key={priority}>{priorities[priority].label}</MenuItem>
        ))}
      </TextField>
    </Stack>
  );
}

export function useCardSearch(onResetPage?: () => void) {
  const [search, setSearch] = useState("");
  const [term, setTerm] = useState("");
  useEffect(() => {
    const timer = window.setTimeout(() => setTerm(search.trim()), 250);
    return () => window.clearTimeout(timer);
  }, [search]);
  return { search, term, changeSearch: (value: string) => {
    setSearch(value);
    onResetPage?.();
  } };
}

export function CardSearch({ label, value, onChange }: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return <TextField fullWidth size="small" type="search" label={label} value={value}
    onChange={(event) => onChange(event.target.value)}
    slotProps={{
      input: { startAdornment: <InputAdornment position="start"><SearchOutlined fontSize="small" /></InputAdornment> },
      htmlInput: { maxLength: 200 },
    }}
  />;
}
