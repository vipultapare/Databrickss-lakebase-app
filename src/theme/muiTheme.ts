import { createTheme } from '@mui/material/styles';

export const muiTheme = createTheme({
  palette: {
    mode: 'light',
    primary: {
      main: '#135036',
      light: '#1c7c50',
      dark: '#0e3b27',
      contrastText: '#ffffff',
    },
    secondary: {
      main: '#56b685',
      light: '#e6f5ee',
      dark: '#1c7c50',
      contrastText: '#141c18',
    },
    error: {
      main: '#d14343',
      light: '#fdecec',
    },
    warning: {
      main: '#c48b1a',
      light: '#fef6e2',
    },
    success: {
      main: '#1a7a4c',
      light: '#e6f5ee',
    },
    background: {
      default: '#f2f4f3',
      paper: '#ffffff',
    },
    text: {
      primary: '#141c18',
      secondary: '#68756e',
    },
    divider: '#e9ecea',
  },
  shape: {
    borderRadius: 16,
  },
  typography: {
    fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
    h4: {
      fontWeight: 700,
      letterSpacing: '-0.025em',
      color: '#141c18',
    },
    h5: {
      fontWeight: 700,
      letterSpacing: '-0.02em',
      color: '#141c18',
    },
    h6: {
      fontWeight: 600,
      letterSpacing: '-0.015em',
      color: '#141c18',
    },
    button: {
      textTransform: 'none',
      fontWeight: 600,
      letterSpacing: '-0.005em',
    },
  },
  components: {
    MuiButton: {
      defaultProps: {
        disableElevation: true,
      },
      styleOverrides: {
        root: {
          borderRadius: 9999,
          paddingInline: 20,
          paddingBlock: 9,
          fontSize: '0.875rem',
        },
        contained: {
          '&.MuiButton-colorPrimary': {
            backgroundColor: '#135036',
            '&:hover': {
              backgroundColor: '#0e3b27',
            },
          },
        },
        outlined: {
          borderColor: '#d5dcd8',
          color: '#141c18',
          backgroundColor: '#ffffff',
          '&:hover': {
            borderColor: '#135036',
            backgroundColor: '#f4f8f6',
          },
        },
      },
    },
    MuiDialog: {
      styleOverrides: {
        paper: {
          borderRadius: 24,
          border: '1px solid #e9ecea',
          boxShadow: '0 24px 48px rgba(17, 28, 24, 0.14)',
        },
      },
    },
    MuiPopover: {
      styleOverrides: {
        paper: {
          borderRadius: 18,
          border: '1px solid #e9ecea',
          boxShadow: '0 14px 36px rgba(17, 28, 24, 0.12)',
        },
      },
    },
    MuiMenu: {
      styleOverrides: {
        paper: {
          borderRadius: 16,
          border: '1px solid #e9ecea',
          boxShadow: '0 14px 36px rgba(17, 28, 24, 0.1)',
        },
      },
    },
    MuiTooltip: {
      styleOverrides: {
        tooltip: {
          borderRadius: 10,
          backgroundColor: '#141c18',
          fontSize: '0.75rem',
          padding: '6px 10px',
        },
      },
    },
    MuiTableCell: {
      styleOverrides: {
        head: {
          color: '#68756e',
          fontWeight: 600,
          fontSize: '0.75rem',
          textTransform: 'uppercase',
          letterSpacing: '0.04em',
          borderBottom: '1px solid #e9ecea',
          backgroundColor: '#fafbfb',
        },
        body: {
          borderBottom: '1px solid #f0f2f1',
          fontSize: '0.875rem',
          color: '#141c18',
        },
      },
    },
  },
});
