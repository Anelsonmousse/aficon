import { SymbolView, SymbolViewProps, SymbolWeight } from 'expo-symbols';
import { StyleProp, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Component, ErrorInfo, ReactNode } from 'react';

// Map SF Symbols to Ionicons equivalents
const symbolToIconMap: Record<string, string> = {
  'house.fill': 'home',
  'square.grid.2x2.fill': 'grid',
  'trophy.fill': 'trophy',
  'person.fill': 'person',
};

// Error boundary for IconSymbol
class IconSymbolErrorBoundary extends Component<
  { children: ReactNode; name: string; size: number; color: string; style?: StyleProp<ViewStyle> },
  { hasError: boolean }
> {
  constructor(props: any) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.warn('IconSymbol error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      const iconName = symbolToIconMap[this.props.name] || 'help-circle';
      return (
        <Ionicons
          name={iconName as any}
          size={this.props.size}
          color={this.props.color}
          style={this.props.style}
        />
      );
    }

    return this.props.children;
  }
}

export function IconSymbol({
  name,
  size = 24,
  color,
  style,
  weight = 'regular',
}: {
  name: SymbolViewProps['name'];
  size?: number;
  color: string;
  style?: StyleProp<ViewStyle>;
  weight?: SymbolWeight;
}) {
  // Use Ionicons as fallback if name is not provided
  if (!name) {
    return (
      <Ionicons
        name="help-circle"
        size={size}
        color={color}
        style={style}
      />
    );
  }

  return (
    <IconSymbolErrorBoundary name={name} size={size} color={color} style={style}>
      <SymbolView
        weight={weight}
        tintColor={color}
        resizeMode="scaleAspectFit"
        name={name}
        style={[
          {
            width: size,
            height: size,
          },
          style,
        ]}
      />
    </IconSymbolErrorBoundary>
  );
}
