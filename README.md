# PAMTEK Inverter Flow Card (wide)

Кастомна картка Home Assistant для гібридних інверторів на платформі **PAMTEK**:
**AOHAI · Sandisolar · Megatron · Coretech NewGen**.
Схема потоків енергії на всю ширину з фіксованою висотою.

![Wide](images/Screenshot 2026-12-11 110812.png)
![Mobile](images/mobile.png)

## Можливості

- Розтягується на всю ширину (у вигляді «Секції» займає всі колонки), висота задається `height`.
- Малюнок інвертора в центрі: світлодіоди STATUS / PV / BAT / LOAD / GRID, екран із живими значеннями; коли мережі немає — мигають.
- Кульки на лініях потоків чергуються кольорами джерел: **жовтий — PV, синій — мережа, помаранчевий — АКБ**.
- Шкали PV, мережі, АКБ (SOC двох батарей), навантаження; клік по шкалі — деталі (датчики напруги, струму тощо).
- Прогноз сонячної генерації (сьогодні/завтра), піктограма хмар при низькому прогнозі (необов'язково).
- Smart Load (розетка під інвертором) — необов'язково.
- Індикація «НЕМАЄ МЕРЕЖІ» та «ВІДКЛЮЧЕНО РЕЛЕ».
- Без залежностей.

## Встановлення

### HACS (власний репозиторій)

1. HACS → ⋮ → **Custom repositories**.
2. Додайте URL цього репозиторію, категорія **Dashboard** (Lovelace).
3. Встановіть **PAMTEK Inverter Flow Card (wide)** і перезавантажте браузер.

### Вручну

1. Скопіюйте `dist/inverter-flow-card-wide.js` до `/config/www/community/inverter-flow-card/`.
2. **Налаштування → Панелі → ⋮ → Ресурси** → додайте:
   - URL: `/local/community/inverter-flow-card/inverter-flow-card-wide.js`
   - Тип: **Модуль JavaScript**
3. Оновіть сторінку (Ctrl+F5).

## Конфігурація

Замініть назви сутностей (`sensor.…`, `switch.…`) на **свої** — їх можна подивитись у **Налаштування → Пристрої та служби → Сутності**.

Мінімальний приклад (обов'язкові лише `power` у кожній секції):

```yaml
type: custom:inverter-flow-card-wide
pv:
  power: sensor.YOUR_PV_POWER
  limit: 4
battery:
  power: sensor.YOUR_BATTERY_POWER
  soc: sensor.YOUR_BATTERY_SOC
  limit: 6
grid:
  power: sensor.YOUR_GRID_POWER
  limit: 5
load:
  power: sensor.YOUR_LOAD_POWER
  limit: 12
```

Повний приклад з усіма параметрами:

```yaml
type: custom:inverter-flow-card-wide
height: 270                      # px, необов'язково (за замовчуванням 270)
grid_voltage_threshold: 180      # В; нижче цього значення мережі немає
detail_timeout: 15               # с, автозакриття деталей (0 = не закривати)
color_mode: gradient             # gradient або steps
pv:
  power: sensor.YOUR_PV_POWER                  # потужність PV
  voltage: sensor.YOUR_PV_VOLTAGE              # для деталей
  current: sensor.YOUR_PV_CURRENT              # для деталей
  today: sensor.YOUR_PV_ENERGY_TODAY           # для деталей
  limit: 4                                     # кВт — кінець шкали
  forecast_today: sensor.YOUR_FORECAST_TODAY       # необов'язково, kWh (залишок на сьогодні)
  forecast_tomorrow: sensor.YOUR_FORECAST_TOMORROW # необов'язково, kWh
  forecast_threshold: 3                        # kWh; нижче — піктограма хмар
battery:
  power: sensor.YOUR_BATTERY_POWER             # + заряд, − розряд
  soc: sensor.YOUR_BATTERY_SOC                 # загальний SOC
  packs: sensor.YOUR_ACTIVE_PACKS              # для деталей
  limit: 6
  bms1:                                        # необов'язково (перша батарея)
    soc: sensor.YOUR_BMS1_SOC
    power: sensor.YOUR_BMS1_POWER
    current: sensor.YOUR_BMS1_CURRENT
  bms2:                                        # необов'язково (друга батарея)
    soc: sensor.YOUR_BMS2_SOC
    power: sensor.YOUR_BMS2_POWER
    current: sensor.YOUR_BMS2_CURRENT
grid:
  power: sensor.YOUR_GRID_POWER
  voltage: sensor.YOUR_GRID_VOLTAGE            # визначає наявність мережі
  current: sensor.YOUR_GRID_CURRENT
  switch: switch.YOUR_GRID_RELAY               # необов'язково, реле мережі
  limit: 5
load:
  power: sensor.YOUR_LOAD_POWER
  voltage: sensor.YOUR_OUTPUT_VOLTAGE
  current: sensor.YOUR_OUTPUT_CURRENT
  limit: 12
inverter:                                      # необов'язково
  switch: switch.YOUR_INVERTER_POWER_SWITCH    # ON / OFF під малюнком
  mode: sensor.YOUR_INVERTER_MODE              # режим над малюнком
smartload:                                     # необов'язково
  power: sensor.YOUR_SMART_LOAD_POWER
  limit: 3                                     # кВт, для кольору
  voltage: sensor.YOUR_SMART_LOAD_VOLTAGE      # для підказки
  current: sensor.YOUR_SMART_LOAD_CURRENT      # для підказки
```

Обов'язкові секції: `pv`, `battery`, `grid`, `load`. Потужність приймається у W, kW або MW — одиниці визначаються автоматично. Прогноз у Wh/kWh/MWh.

### Режими інвертора (`inverter.mode`)

Число або текст: `0 Waiting`, `1 On-grid`, `2 Off-grid`, `3 Fault`, `4 Flashing`, `5 Bypass`, `6 Self-charge`, `7 Generator`.

## Ліцензія

MIT
