import { Box } from "@mui/material";
import { useTranslation } from "react-i18next";
import guideHtml from "../docs/MIHUB-Client-Portal-User-Guide.html?raw";

const embeddedGuide = guideHtml.replace(/href="#([^"]+)"/g, 'href="about:srcdoc#$1"');

export function PortalDocumentationPage() {
  const { t } = useTranslation();

  return (
    <Box
      component="iframe"
      title={t("navigation.portalDocumentation")}
      srcDoc={embeddedGuide}
      sandbox="allow-popups allow-popups-to-escape-sandbox"
      sx={{ display: "block", width: "100%", height: "calc(100dvh - 120px)", minHeight: 360, border: 0 }}
    />
  );
}
