# PAMTEK Inverter Flow Card (wide)

Кастомна картка Home Assistant для гібридних інверторів на платформі **PAMTEK**:
**AOHAI · Sandisolar · Megatron · Coretech NewGen**.
Схема потоків енергії на всю ширину з фіксованою висотою.

![Wide](images/wide.png)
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

```yaml
type: custom:inverter-flow-card-wide
height: 270                      # px, необов'язково
grid_voltage_threshold: 180      # В; нижче — мережі немає
detail_timeout: 15               # с, автозакриття деталей
color_mode: gradient             # або steps
pv:
  power: sensor.pv_power_fast
  voltage: sensor.ao_hai_inverter_pv1_voltage
  current: sensor.ao_hai_inverter_pv1_current
  today: sensor.ao_hai_inverter_solar_generation_today
  limit: 4
  forecast_today: sensor.helios_forecast_energy_today_remaining   # необов'язково
  forecast_tomorrow: sensor.helios_forecast_energy_day_2          # необов'язково
  forecast_threshold: 3
battery:
  power: sensor.utility_room_jk_bms_dual_gateway_total_power      # мінус = розряд
  soc: sensor.ao_hai_inverter_battery_soc
  packs: sensor.utility_room_jk_bms_dual_gateway_active_packs
  limit: 6
  bms1:
    soc: sensor.utility_room_jk_bms_dual_gateway_bms1_soc
    power: sensor.utility_room_jk_bms_dual_gateway_bms1_power
    current: sensor.utility_room_jk_bms_dual_gateway_bms1_current
  bms2:
    soc: sensor.utility_room_jk_bms_dual_gateway_bms2_soc
    power: sensor.utility_room_jk_bms_dual_gateway_bms2_power
    current: sensor.utility_room_jk_bms_dual_gateway_bms2_current
grid:
  switch: switch.maingrid_in
  power: sensor.maingrid_in_power
  voltage: sensor.maingrid_in_voltage
  current: sensor.maingrid_in_current
  limit: 5
load:
  power: sensor.ao_hai_inverter_power_out_load
  voltage: sensor.ao_hai_inverter_inverter_voltage
  current: sensor.ao_hai_inverter_inverter_current
  limit: 12
inverter:
  switch: switch.ao_hai_inverter_power_switch
  mode: sensor.ao_hai_inverter_inverter_mode
smartload:                        # необов'язково
  power: sensor.utility_room_aohai_inverter_smart_load_power
  limit: 3                        # кВт, для кольору
  voltage: sensor.example_voltage # для підказки
  current: sensor.example_current # для підказки
```

Обов'язкові секції: `pv`, `battery`, `grid`, `load`. Потужність приймається у W, kW або MW — одиниці визначаються автоматично. Прогноз у Wh/kWh/MWh.

### Режими інвертора (`inverter.mode`)

Число або текст: `0 Waiting`, `1 On-grid`, `2 Off-grid`, `3 Fault`, `4 Flashing`, `5 Bypass`, `6 Self-charge`, `7 Generator`.

## Ліцензія

MIT
