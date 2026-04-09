import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';

const USER_ID_KEY = 'forjafit_user_id';

type UserStore = {
  userId: string;
  initUser: () => Promise<void>;
};

export const useUserStore = create<UserStore>()((set) => ({
  userId: '',

  initUser: async () => {
    let id = await AsyncStorage.getItem(USER_ID_KEY);
    if (!id) {
      id = crypto.randomUUID();
      await AsyncStorage.setItem(USER_ID_KEY, id);
    }
    set({ userId: id });
  },
}));
