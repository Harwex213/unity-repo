import { useState } from "react";
import { MenuScreen } from "../../common/menu-screen";
import { navigate } from "../../common/router";
import { Button, Field, Range, Select } from "../../common/ui";
import { steps } from "./steps";
import type { TOption } from "../../common/ui";
import type { TPage } from "../types";

// Настройки: language, volume and graphics.

const QUALITY: TOption[] = [
  { value: "low", label: "Низкое" },
  { value: "medium", label: "Среднее" },
  { value: "high", label: "Высокое" },
  { value: "ultra", label: "Ультра" },
];

const SettingsPage = () => {
  const [language, setLanguage] = useState("ru");
  const [sound, setSound] = useState(80);
  const [music, setMusic] = useState(55);
  const [resolution, setResolution] = useState("1920x1080");
  const [textures, setTextures] = useState("high");
  const [shadows, setShadows] = useState("medium");
  const [effects, setEffects] = useState("high");

  return (
    <MenuScreen
      title="Настройки"
      width={720}
      footer={
        <Button size="big" guide="back" onClick={() => navigate("/main")}>
          Назад
        </Button>
      }
    >
      <div className="col" style={{ gap: 18 }}>
        <Field label="Язык" guide="language">
          <Select
            value={language}
            onChange={setLanguage}
            options={[
              { value: "ru", label: "Русский" },
              { value: "en", label: "English" },
              { value: "be", label: "Беларуская" },
            ]}
          />
        </Field>
        <Field label="Громкость звука" guide="sound">
          <Range value={sound} onChange={setSound} />
        </Field>
        <Field label="Громкость музыки" guide="music">
          <Range value={music} onChange={setMusic} />
        </Field>
        <div data-guide="graphics" className="panel-soft" style={{ padding: 16 }}>
          <div className="field-label" style={{ marginBottom: 12 }}>
            Настройки графики
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
            <Field label="Разрешение">
              <Select
                value={resolution}
                onChange={setResolution}
                options={["1280x720", "1600x900", "1920x1080", "2560x1440", "3840x2160"].map((value) => ({
                  value,
                  label: value.replace("x", " × "),
                }))}
              />
            </Field>
            <Field label="Качество текстур">
              <Select value={textures} onChange={setTextures} options={QUALITY} />
            </Field>
            <Field label="Качество теней">
              <Select value={shadows} onChange={setShadows} options={QUALITY} />
            </Field>
            <Field label="Качество спецэффектов">
              <Select value={effects} onChange={setEffects} options={QUALITY} />
            </Field>
          </div>
        </div>
      </div>
    </MenuScreen>
  );
};

const page: TPage = {
  id: "settings",
  path: "/settings",
  title: "Настройки",
  Component: SettingsPage,
  steps,
  alwaysTag: "на экране",
};

export { page };
