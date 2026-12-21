import { fireEvent, render, screen } from '@testing-library/react-native';
import { Button } from './Button';

describe('Button', () => {
  it('roept onPress aan', async () => {
    const onPress = jest.fn();
    await render(<Button title="Boek" onPress={onPress} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Boek' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });
  it('roept onPress niet aan bij disabled', async () => {
    const onPress = jest.fn();
    await render(<Button title="Boek" onPress={onPress} disabled />);
    await fireEvent.press(screen.getByRole('button', { name: 'Boek' }));
    expect(onPress).not.toHaveBeenCalled();
  });
  it('roept onPress niet aan bij loading en toont een spinner', async () => {
    const onPress = jest.fn();
    await render(<Button title="Boek" onPress={onPress} loading testID="b" />);
    await fireEvent.press(screen.getByTestId('b'));
    expect(onPress).not.toHaveBeenCalled();
    expect(screen.getByTestId('button-spinner')).toBeTruthy();
    expect(screen.getByTestId('b').props.accessibilityState).toMatchObject({ busy: true, disabled: true });
  });
});
