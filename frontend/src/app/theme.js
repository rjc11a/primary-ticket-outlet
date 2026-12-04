import { createTheme } from '@mui/material/styles';

const theme = createTheme({
  palette: {
    primary: {
      main: '#6a1b9a',
      light: '#9c4dcc',
      dark: '#38006b',
      contrastText: '#ffffff',
    },
    secondary: {
      main: '#ab47bc',
      light: '#df78ef',
      dark: '#790e8b',
      contrastText: '#ffffff',
    },
    info: {
      main: '#7e57c2',
    },
    background: {
      default: '#f6f2fa',
      paper: '#ffffff',
    },
  },
});

export default theme;
