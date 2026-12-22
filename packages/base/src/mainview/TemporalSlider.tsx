import {
  faBackwardStep,
  faForwardStep,
  faPause,
  faPlay,
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  IDict,
  IJGISFilterItem,
  IJGISLayerDocChange,
  IJupyterGISDoc,
  IJupyterGISModel,
} from '@jupytergis/schema';
import { format, isValid, parse } from 'date-fns';
import {
  daysInYear,
  millisecondsInDay,
  millisecondsInHour,
  millisecondsInMinute,
  millisecondsInSecond,
  millisecondsInWeek,
  minutesInMonth,
} from 'date-fns/constants';
import React, { useEffect, useRef, useState } from 'react';

import { useGetProperties } from '@/src/features/layers/symbology/hooks/useGetProperties';
import { Button } from '@/src/shared/components/Button';
import {
  NativeSelect,
  NativeSelectOption,
} from '@/src/shared/components/NativeSelect';
import { Slider } from '@/src/shared/components/Slider';
import {
  ToggleGroup,
  ToggleGroupItem,
} from '@/src/shared/components/ToggleGroup';

interface ITemporalSliderProps {
  model: IJupyterGISModel;
  filterStates: IDict<IJGISFilterItem | undefined>;
}

// List of common date formats to try
// TODO: Not even close to every valid format
const commonDateFormats = [
  'yyyy-MM-dd', // ISO format (e.g., 2023-10-05)
  'dd/MM/yyyy', // European format (e.g., 05/10/2023)
  'MM/dd/yyyy', // US format (e.g., 10/05/2023)
  'yyyyMMdd', // Compact format (e.g., 20231005)
  'dd-MM-yyyy', // European format with hyphens (e.g., 05-10-2023)
  'MM-dd-yyyy', // US format with hyphens (e.g., 10-05-2023)
  'yyyy/MM/dd', // ISO format with slashes (e.g., 2023/10/05)
  'dd.MM.yyyy', // European format with dots (e.g., 05.10.2023)
  'MM.dd.yyyy', // US format with dots (e.g., 10.05.2023)
];

// Time steps in milliseconds
const stepMap = {
  millisecond: 1,
  second: millisecondsInSecond,
  minute: millisecondsInMinute,
  hour: millisecondsInHour,
  day: millisecondsInDay,
  week: millisecondsInWeek,
  month: minutesInMonth * millisecondsInMinute,
  year: millisecondsInDay * daysInYear,
};

const MAX_FRAMES = 10000;
const FPS_OPTIONS = [1, 2, 5, 10, 30];
const MAX_TICKS = 50;

const TemporalSlider: React.FC<ITemporalSliderProps> = ({
  model,
  filterStates,
}) => {
  const [layerId, setLayerId] = useState('');
  const [selectedFeature, setSelectedFeature] = useState('');
  const [minMax, setMinMax] = useState({ min: 0, max: 1 }); // min/max of data values
  const [validFeatures, setValidFeatures] = useState<string[]>([]);
  const [dateFormat, setDateFormat] = useState('yyyy-MM-dd');
  const [step, setStep] = useState(stepMap.year);
  const [currentValue, setCurrentValue] = useState(0);
  const [fps, setFps] = useState(1);
  const [validSteps, setValidSteps] = useState<IDict>({});
  const [isPlaying, setIsPlaying] = useState(false);

  const layerIdRef = useRef('');

  const { featureProperties } = useGetProperties({ layerId, model });

  useEffect(() => {
    // This is for when the selected layer changes
    const handleSelectedChanged = () => {
      if (!model.localState?.selected?.value) {
        return;
      }

      const selectedLayerId = Object.keys(model.localState.selected.value)[0];

      // reset
      if (selectedLayerId !== layerIdRef.current) {
        setLayerId(selectedLayerId);
        setDateFormat('yyyy-MM-dd');
        setFps(1);
      }
    };

    // this is for when the layer itself changes
    const handleSharedLayersChanged = (
      _: IJupyterGISDoc,
      change: IJGISLayerDocChange,
    ) => {
      // Get the changes for the selected layer
      const selectedLayer = change.layerChange?.find(
        (layer) => layer.id === layerIdRef.current,
      );

      // Bail if there's no relevant change
      if (!selectedLayer?.newValue) {
        return;
      }

      const { newValue, oldValue } = selectedLayer;

      // If layer was deleted (empty object) or the layer type changed, close the temporal controller
      if (
        Object.keys(newValue).length === 0 ||
        newValue.type !== oldValue.type
      ) {
        if (model.isTemporalControllerActive) {
          model.toggleTemporalController();
        }
      }
    };

    // Initial state
    handleSelectedChanged();

    model.selectedChanged.connect(handleSelectedChanged);
    model.sharedLayersChanged.connect(handleSharedLayersChanged);

    return () => {
      model.selectedChanged.disconnect(handleSelectedChanged);
      model.sharedLayersChanged.disconnect(handleSharedLayersChanged);
      removeFilter();
    };
  }, []);

  useEffect(() => {
    layerIdRef.current = layerId;
  }, [layerId]);

  useEffect(() => {
    const results: string[] = [];

    for (const [key, set] of Object.entries(featureProperties)) {
      if (set.size === 0) {
        continue;
      }

      const sampleValue = set.values().next().value;

      // Validate value type
      const isString = typeof sampleValue === 'string';
      const isInteger = Number.isInteger(sampleValue);
      if (!isString && !isInteger) {
        continue;
      }

      // Date validation
      if (isString) {
        const dateFormatFromString = determineDateFormat(sampleValue);

        if (!dateFormatFromString) {
          continue;
        }
        setDateFormat(dateFormatFromString);
      }

      results.push(key);
    }

    // if we have state then remove the ms from the converted feature name
    const currentState = filterStates[layerId];
    const currentFeature = currentState?.feature.slice(0, -2);
    setValidFeatures(results);
    setSelectedFeature(currentFeature ?? results[0]);
  }, [featureProperties]);

  useEffect(() => {
    if (!selectedFeature || !featureProperties[selectedFeature]) {
      return;
    }

    // Get and validate values
    const valueSet = featureProperties[selectedFeature];
    if (valueSet.size === 0) {
      return;
    }

    const values = Array.from(valueSet);
    const [firstValue] = values;

    // Check the type of the first element
    const isString = typeof firstValue === 'string';

    let convertedValues: number[];

    if (isString) {
      convertedValues = values.map((value) => Date.parse(value)); // Convert all strings to milliseconds
    } else {
      convertedValues = values; // Keep numbers as they are
    }

    // Calculate min and max
    const min = Math.min(...convertedValues);
    const max = Math.max(...convertedValues);

    // Get valid step options
    const filteredSteps = Object.fromEntries(
      Object.entries(stepMap).filter(
        ([, val]) => val < max - min && (max - min) / val <= MAX_FRAMES,
      ),
    );

    const step =
      Object.values(filteredSteps).slice(-1)[0] ?? stepMap.millisecond;

    setValidSteps(filteredSteps);
    setStep(step);
    setMinMax({ min, max });

    model.addFeatureAsMs(layerId, selectedFeature);
  }, [selectedFeature]);

  // minMax needs to be set before current value so the slider displays correctly
  useEffect(() => {
    const currentState = filterStates[layerId];

    setCurrentValue(
      typeof currentState?.value === 'number' ? currentState.value : minMax.min,
    );
  }, [minMax]);

  // Guess the date format from a date string
  const determineDateFormat = (dateString: string): string | null => {
    for (const format of commonDateFormats) {
      const parsedDate = parse(dateString, format, new Date());
      if (isValid(parsedDate)) {
        return format; // Return the format if the date is valid
      }
    }
    return null; // Return null if no format matches
  };

  // Convert milliseconds back to the original date string format
  const millisecondsToDateString = (
    milliseconds: number,
    dateFormat: string,
  ): string => {
    const date = new Date(milliseconds); // Create a Date object from milliseconds
    return format(date, dateFormat); // Format back to the original string format
  };

  const span = minMax.max - minMax.min;
  const frames = Math.max(1, Math.ceil(span / step));
  const lastValue = minMax.min + (frames - 1) * step;
  const windowFormat = step < stepMap.day ? `${dateFormat} HH:mm` : dateFormat;
  const ticks: number[] = [];
  if (frames <= MAX_TICKS) {
    for (let frame = 0; frame < frames; frame++) {
      ticks.push(((frame * step) / span) * 100);
    }
    ticks.push(100);
  }

  useEffect(() => {
    applyFilter(currentValue);
  }, [currentValue, step, selectedFeature]);

  useEffect(() => {
    if (!isPlaying) {
      return;
    }
    const interval = setInterval(() => {
      setCurrentValue((prev) => Math.min(prev + step, lastValue));
    }, 1000 / fps);
    return () => clearInterval(interval);
  }, [isPlaying, step, fps, minMax]);

  useEffect(() => {
    if (currentValue >= lastValue) {
      setIsPlaying(false);
    }
  }, [currentValue]);

  const togglePlay = () => {
    if (!isPlaying && currentValue >= lastValue) {
      setCurrentValue(minMax.min);
    }
    setIsPlaying(!isPlaying);
  };

  const applyFilter = (value: number) => {
    const newFilter = {
      feature: `${selectedFeature}ms`,
      operator: 'between' as const,
      value: value,
      betweenMin: value,
      betweenMax: value + step,
    };

    const layer = model.getLayer(layerId);
    if (!layer) {
      return;
    }

    const appliedFilters = layer.filters?.appliedFilters || [];
    const logicalOp = layer.filters?.logicalOp || 'all';

    // This is the only way to add a 'between' filter so
    // find the index of the existing 'between' filter
    const betweenFilterIndex = appliedFilters.findIndex(
      (filter) => filter.operator === 'between',
    );

    if (betweenFilterIndex !== -1) {
      // If found, replace the existing filter
      appliedFilters[betweenFilterIndex] = {
        ...newFilter,
      };
    } else {
      // If not found, add the new filter
      appliedFilters.push(newFilter);
    }

    // Apply the updated filters to the layer
    layer.filters = { logicalOp, appliedFilters };
    model.triggerLayerUpdate(layerId, layer);
  };

  const removeFilter = () => {
    const layer = model.getLayer(layerIdRef.current);
    if (!layer) {
      return;
    }

    const appliedFilters = layer.filters?.appliedFilters || [];
    const logicalOp = layer.filters?.logicalOp || 'all';

    // This is the only way to add a 'between' filter so
    // find the index of the existing 'between' filter
    const betweenFilterIndex = appliedFilters.findIndex(
      (filter) => filter.operator === 'between',
    );

    if (betweenFilterIndex !== -1) {
      // If found, replace the existing filter
      appliedFilters.splice(betweenFilterIndex, 1);
    }

    // Apply the updated filters to the layer
    layer.filters = { logicalOp, appliedFilters };
    model.triggerLayerUpdate(layerIdRef.current, layer);
  };

  return (
    <div className="jp-gis-temporal-slider-container">
      <div className="jp-gis-temporal-slider-playback">
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="Previous step"
          title="Previous step"
          disabled={currentValue <= minMax.min}
          onClick={() =>
            setCurrentValue(Math.max(currentValue - step, minMax.min))
          }
        >
          <FontAwesomeIcon icon={faBackwardStep} />
        </Button>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={isPlaying ? 'Pause' : 'Play'}
          title={isPlaying ? 'Pause' : 'Play'}
          onClick={togglePlay}
        >
          <FontAwesomeIcon icon={isPlaying ? faPause : faPlay} />
        </Button>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="Next step"
          title="Next step"
          disabled={currentValue >= lastValue}
          onClick={() =>
            setCurrentValue(Math.min(currentValue + step, lastValue))
          }
        >
          <FontAwesomeIcon icon={faForwardStep} />
        </Button>
      </div>
      <span className="jp-gis-temporal-slider-window">
        {millisecondsToDateString(currentValue, windowFormat)} →{' '}
        {millisecondsToDateString(currentValue + step, windowFormat)}
      </span>
      <div className="jp-gis-temporal-slider-track">
        <Slider
          min={minMax.min}
          max={minMax.max}
          step={step}
          value={[currentValue]}
          aria-label="Time"
          onValueChange={(value) =>
            setCurrentValue(
              Math.min(Array.isArray(value) ? value[0] : value, lastValue),
            )
          }
        />
        <div
          className="jp-gis-temporal-slider-ticks"
          aria-hidden="true"
        >
          {ticks.map((left) => (
            <span
              key={left}
              style={{ left: `${left}%` }}
            />
          ))}
        </div>
        <div className="jp-gis-temporal-slider-bounds">
          <span>{millisecondsToDateString(minMax.min, dateFormat)}</span>
          <span>{millisecondsToDateString(minMax.max, dateFormat)}</span>
        </div>
      </div>
      <ToggleGroup
        variant="outline"
        size="sm"
        spacing={0}
        aria-label="Step"
        value={[String(step)]}
        onValueChange={(value) => {
          if (!value[0]) {
            return;
          }
          const newStep = +value[0];
          setStep(newStep);
          setCurrentValue(
            minMax.min +
              Math.floor((currentValue - minMax.min) / newStep) * newStep,
          );
        }}
      >
        {Object.entries(validSteps).map(([key, val]) => (
          <ToggleGroupItem
            key={key}
            value={String(val)}
            title={`Step: one ${key}`}
            className="capitalize"
          >
            {key}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <NativeSelect
        size="sm"
        aria-label="Speed"
        title="Speed"
        value={fps}
        onChange={(e) => setFps(+e.target.value)}
      >
        {FPS_OPTIONS.map((option) => (
          <NativeSelectOption
            key={option}
            value={option}
          >
            {option} fps
          </NativeSelectOption>
        ))}
      </NativeSelect>
      <NativeSelect
        size="sm"
        aria-label="Time field"
        title="Time field"
        value={selectedFeature}
        onChange={(e) => setSelectedFeature(e.target.value)}
      >
        {validFeatures.map((feature) => (
          <NativeSelectOption
            key={feature}
            value={feature}
          >
            {feature}
          </NativeSelectOption>
        ))}
      </NativeSelect>
    </div>
  );
};

export default TemporalSlider;
