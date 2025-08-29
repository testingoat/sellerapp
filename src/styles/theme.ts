import {StyleSheet} from 'react-native';

export const sellerTheme = {
  colors: {
    // Primary business colors
    primary: '#1565C0', // Professional blue
    primaryLight: '#42A5F5',
    primaryDark: '#0D47A1',
    secondary: '#FFA726', // Warning/attention orange
    secondaryLight: '#FFD54F',
    secondaryDark: '#FF8F00',

    // Status colors
    success: '#2E7D32', // Revenue/profit green
    successLight: '#66BB6A',
    warning: '#F57C00', // Alert orange
    error: '#C62828', // Loss/error red
    errorLight: '#EF5350',

    // Text on colored backgrounds
    onPrimary: '#FFFFFF', // Text on primary color
    onSecondary: '#000000', // Text on secondary color
    onSuccess: '#FFFFFF', // Text on success color
    onError: '#FFFFFF', // Text on error color
    onWarning: '#000000', // Text on warning color

    // Background & surface
    background: '#FAFAFA', // Clean light background
    surface: '#FFFFFF', // Card/surface white
    surfaceVariant: '#F5F5F5', // Secondary surfaces
    outline: '#E0E0E0', // Borders and dividers

    // Text colors
    onSurface: '#212121', // Primary text
    onSurfaceVariant: '#757575', // Secondary text

    // Business-specific colors
    revenue: '#4CAF50', // Positive revenue
    expense: '#F44336', // Expenses/costs
    pending: '#FF9800', // Pending orders
    completed: '#2E7D32', // Completed orders
    analytics: '#3F51B5', // Charts and data
    neutral: '#9E9E9E', // Neutral elements
  },

  typography: {
    // Business-focused typography scale
    display: {fontSize: 24, fontWeight: '700' as const}, // Dashboard headers
    headline: {fontSize: 20, fontWeight: '600' as const}, // Section titles
    title: {fontSize: 18, fontWeight: '500' as const}, // Card titles
    body: {fontSize: 16, fontWeight: '400' as const}, // Regular text
    caption: {fontSize: 14, fontWeight: '400' as const}, // Supporting text
    label: {fontSize: 12, fontWeight: '500' as const}, // Labels and tags
    button: {fontSize: 16, fontWeight: '600' as const}, // Button text
  },

  spacing: {
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 32,
    xxl: 48,
  },

  borderRadius: {
    sm: 4,
    md: 8,
    lg: 12,
    xl: 16,
    full: 999, // Full rounded corners
  },

  elevation: {
    card: 2, // Subtle shadow for cards
    modal: 8, // Prominent shadow for modals
    fab: 6, // Floating action buttons
  },
};

export const globalStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: sellerTheme.colors.background,
  },
  screen: {
    flex: 1,
    backgroundColor: sellerTheme.colors.background,
    padding: sellerTheme.spacing.md,
  },
  card: {
    backgroundColor: sellerTheme.colors.surface,
    borderRadius: sellerTheme.borderRadius.lg,
    padding: sellerTheme.spacing.md,
    marginVertical: sellerTheme.spacing.sm,
    elevation: sellerTheme.elevation.card,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  spaceBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: sellerTheme.typography.headline.fontSize,
    fontWeight: sellerTheme.typography.headline.fontWeight,
    color: sellerTheme.colors.onSurface,
  },
  cardTitle: {
    fontSize: sellerTheme.typography.title.fontSize,
    fontWeight: sellerTheme.typography.title.fontWeight,
    color: sellerTheme.colors.onSurface,
    marginBottom: sellerTheme.spacing.sm,
  },
  bodyText: {
    fontSize: sellerTheme.typography.body.fontSize,
    fontWeight: sellerTheme.typography.body.fontWeight,
    color: sellerTheme.colors.onSurface,
  },
  captionText: {
    fontSize: sellerTheme.typography.caption.fontSize,
    fontWeight: sellerTheme.typography.caption.fontWeight,
    color: sellerTheme.colors.onSurfaceVariant,
  },
  shadowSmall: {
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 1},
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  shadowMedium: {
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 4,
  },
});