import { Platform } from 'react-native';
import Constants from 'expo-constants';

let API_BASE;

if (Platform.OS === 'web') {
  API_BASE = 'http://localhost:5001/api';
} else {
  // Extract local IP from Expo hostUri to connect to backend from physical device
  const hostUri = Constants?.expoConfig?.hostUri;
  if (hostUri) {
    const ip = hostUri.split(':')[0];
    API_BASE = `http://${ip}:5001/api`;
  } else {
    API_BASE = 'http://localhost:5001/api';
  }
}

export default API_BASE;
