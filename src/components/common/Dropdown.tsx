import { MenuItem, Select, type SelectChangeEvent } from '@mui/material';
import { ChevronDown } from 'lucide-react';

export interface DropdownOption<T extends string> {
  label: string;
  value: T;
}

interface DropdownProps<T extends string> {
  value: T;
  options: DropdownOption<T>[];
  onChange: (value: T) => void;
  ariaLabel: string;
  size?: 'sm' | 'md';
  prefix?: string;
}

export function Dropdown<T extends string>({
  value,
  options,
  onChange,
  ariaLabel,
  size = 'sm',
  prefix,
}: DropdownProps<T>) {
  const handleChange = (event: SelectChangeEvent<T>) => {
    onChange(event.target.value as T);
  };

  return (
    <Select<T>
      value={value}
      onChange={handleChange}
      inputProps={{ 'aria-label': ariaLabel }}
      IconComponent={(props) => (
        <ChevronDown
          {...props}
          className={`${props.className ?? ''} h-3.5 w-3.5 text-[#5c6862]`}
        />
      )}
      renderValue={(selected) => {
        const match = options.find((opt) => opt.value === selected);
        return (
          <span className="flex items-center gap-1.5 text-[13px] font-medium text-[#141c18]">
            {prefix ? <span className="text-[#7c8781]">{prefix}:</span> : null}
            <span>{match?.label ?? selected}</span>
          </span>
        );
      }}
      sx={{
        borderRadius: 9999,
        backgroundColor: '#ffffff',
        height: size === 'sm' ? 34 : 40,
        fontSize: '0.8125rem',
        '& .MuiSelect-select': {
          paddingLeft: '14px',
          paddingRight: '32px !important',
          paddingTop: 0,
          paddingBottom: 0,
          display: 'flex',
          alignItems: 'center',
        },
        '& .MuiSelect-nativeInput': {
          opacity: 0,
          position: 'absolute',
          pointerEvents: 'none',
        },
        '& .MuiSelect-icon': {
          right: '10px',
          top: 'calc(50% - 7px)',
        },
        '& .MuiOutlinedInput-notchedOutline': {
          borderColor: '#dfe5e1',
          borderWidth: '1px',
        },
        '&:hover .MuiOutlinedInput-notchedOutline': {
          borderColor: '#135036',
        },
        '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
          borderColor: '#135036',
          borderWidth: '1px',
        },
      }}
    >
      {options.map((opt) => (
        <MenuItem
          key={opt.value}
          value={opt.value}
          sx={{
            fontSize: '0.8125rem',
            borderRadius: '10px',
            marginInline: '6px',
            marginBlock: '2px',
            '&.Mui-selected': {
              backgroundColor: '#e6f5ee',
              color: '#135036',
              fontWeight: 600,
              '&:hover': {
                backgroundColor: '#d7eee3',
              },
            },
          }}
        >
          {opt.label}
        </MenuItem>
      ))}
    </Select>
  );
}
