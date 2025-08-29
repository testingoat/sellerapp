import React from 'react';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import Icon from 'react-native-vector-icons/MaterialIcons';
import {TouchableOpacity, View, Text} from 'react-native';

// Import screens
import {LoginScreen} from '../screens/auth/LoginScreen';
import {OTPScreen} from '../screens/auth/OTPScreen';
import {BusinessSetupScreen} from '../screens/auth/BusinessSetupScreen';
import {DashboardScreen} from '../screens/dashboard/DashboardScreen';
import {ProductsScreen} from '../screens/products/ProductsScreen';
import {AddProductScreen} from '../screens/products/AddProductScreen';
import {OrderQueueScreen} from '../screens/orders/OrderQueueScreen';
import {OrderTrackingScreen} from '../screens/orders/OrderTrackingScreen';
import {InventoryScreen} from '../screens/inventory/InventoryScreen';
import {ProfileScreen} from '../screens/profile/ProfileScreen';
import {NotificationCenter} from '../components/notifications/NotificationCenter';
import {AnalyticsScreen} from '../screens/analytics/AnalyticsScreen';

// Import stores
import {useAuthStore} from '../state/authStore';
import {useNotificationStore} from '../state/notificationStore';
import {sellerTheme} from '../styles/theme';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

// Auth Stack
const AuthStack = () => (
  <Stack.Navigator
    screenOptions={{
      headerStyle: {
        backgroundColor: sellerTheme.colors.primary,
      },
      headerTintColor: sellerTheme.colors.onPrimary,
      headerTitleStyle: {
        fontWeight: '600',
      },
    }}>
    <Stack.Screen
      name="Login"
      component={LoginScreen}
      options={{headerShown: false}}
    />
    <Stack.Screen
      name="OTP"
      component={OTPScreen}
      options={{title: 'Verify OTP'}}
    />
    <Stack.Screen
      name="BusinessSetup"
      component={BusinessSetupScreen}
      options={{title: 'Business Setup', headerLeft: () => null}}
    />
  </Stack.Navigator>
);

// Products Stack
const ProductsStack = () => (
  <Stack.Navigator
    screenOptions={{
      headerStyle: {
        backgroundColor: sellerTheme.colors.primary,
      },
      headerTintColor: sellerTheme.colors.onPrimary,
      headerTitleStyle: {
        fontWeight: '600',
      },
    }}>
    <Stack.Screen
      name="ProductsList"
      component={ProductsScreen}
      options={{title: 'Product Management'}}
    />
    <Stack.Screen
      name="AddProduct"
      component={AddProductScreen}
      options={{title: 'Add Product'}}
    />
  </Stack.Navigator>
);

// Dashboard Stack with Notifications
const DashboardStack = () => {
  const {unreadCount} = useNotificationStore();
  
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: {
          backgroundColor: sellerTheme.colors.primary,
        },
        headerTintColor: sellerTheme.colors.onPrimary,
        headerTitleStyle: {
          fontWeight: '600',
        },
      }}>
      <Stack.Screen
        name="DashboardMain"
        component={DashboardScreen}
        options={({navigation}) => ({
          title: 'Business Dashboard',
          headerRight: () => (
            <TouchableOpacity
              style={{marginRight: 15, position: 'relative'}}
              onPress={() => navigation.navigate('Notifications')}
            >
              <Icon
                name="notifications"
                size={24}
                color={sellerTheme.colors.onPrimary}
              />
              {unreadCount > 0 && (
                <View
                  style={{
                    position: 'absolute',
                    top: -5,
                    right: -5,
                    backgroundColor: sellerTheme.colors.error,
                    borderRadius: 10,
                    width: 20,
                    height: 20,
                    justifyContent: 'center',
                    alignItems: 'center',
                  }}
                >
                  <Text
                    style={{
                      color: sellerTheme.colors.onPrimary,
                      fontSize: 10,
                      fontWeight: '600',
                    }}
                  >
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </Text>

                </View>
              )}
            </TouchableOpacity>
          ),
        })}
      />
      <Stack.Screen
        name="Notifications"
        component={NotificationCenter}
        options={{title: 'Notifications'}}
      />
      <Stack.Screen
        name="Analytics"
        component={AnalyticsScreen}
        options={{title: 'Business Analytics'}}
      />
    </Stack.Navigator>
  );
};

// Main Tab Navigator
const MainTabs = () => (
  <Tab.Navigator
    screenOptions={({route}) => ({
      tabBarIcon: ({focused, color, size}) => {
        let iconName: string;

        switch (route.name) {
          case 'Dashboard':
            iconName = 'dashboard';
            break;
          case 'Products':
            iconName = 'inventory';
            break;
          case 'Inventory':
            iconName = 'warehouse';
            break;
          case 'Orders':
            iconName = 'receipt-long';
            break;
          case 'Tracking':
            iconName = 'track-changes';
            break;
          case 'Profile':
            iconName = 'person';
            break;
          default:
            iconName = 'help';
        }

        return <Icon name={iconName} size={size} color={color} />;
      },
      tabBarActiveTintColor: sellerTheme.colors.primary,
      tabBarInactiveTintColor: sellerTheme.colors.onSurfaceVariant,
      tabBarStyle: {
        backgroundColor: sellerTheme.colors.surface,
        borderTopColor: sellerTheme.colors.outline,
        paddingBottom: 5,
        height: 60,
      },
      tabBarLabelStyle: {
        fontSize: 12,
        fontWeight: '500',
      },
      headerStyle: {
        backgroundColor: sellerTheme.colors.primary,
      },
      headerTintColor: sellerTheme.colors.onPrimary,
      headerTitleStyle: {
        fontWeight: '600',
      },
    })}>
    <Tab.Screen
      name="Dashboard"
      component={DashboardStack}
      options={{title: 'Business Dashboard', headerShown: false}}
    />
    <Tab.Screen
      name="Products"
      component={ProductsStack}
      options={{title: 'Product Management', headerShown: false}}
    />
    <Tab.Screen
      name="Inventory"
      component={InventoryScreen}
      options={{title: 'Inventory Tracking'}}
    />
    <Tab.Screen
      name="Orders"
      component={OrderQueueScreen}
      options={{title: 'Order Queue'}}
    />
    <Tab.Screen
      name="Tracking"
      component={OrderTrackingScreen}
      options={{title: 'Order Tracking'}}
    />
    <Tab.Screen
      name="Profile"
      component={ProfileScreen}
      options={{title: 'Seller Profile'}}
    />
  </Tab.Navigator>
);

// Root Navigator
export const AppNavigator: React.FC = () => {
  const {seller} = useAuthStore();

  // Check if seller exists and has completed business setup
  const hasCompletedSetup = seller?.sellerProfile?.businessName;

  if (!seller) {
    // No seller logged in - show auth flow
    return <AuthStack />;
  }

  if (seller && !hasCompletedSetup) {
    // Seller logged in but hasn't completed business setup
    return (
      <Stack.Navigator screenOptions={{headerShown: false}}>
        <Stack.Screen name="BusinessSetup" component={BusinessSetupScreen} />
      </Stack.Navigator>
    );
  }

  // Seller logged in and setup complete - show main app
  return <MainTabs />;
};