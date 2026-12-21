import { Alert } from 'react-native';

export type ConfirmOptions = {
  title: string;
  message: string;
  confirmText: string;
  cancelText: string;
  destructive?: boolean;
};

export function confirm(o: ConfirmOptions): Promise<boolean> {
  return new Promise((resolve) => {
    Alert.alert(
      o.title,
      o.message,
      [
        { text: o.cancelText, style: 'cancel', onPress: () => resolve(false) },
        {
          text: o.confirmText,
          style: o.destructive ? 'destructive' : 'default',
          onPress: () => resolve(true),
        },
      ],
      { cancelable: true, onDismiss: () => resolve(false) },
    );
  });
}
