export interface VoiceConfig {
  channel_id: string;
  enabled: boolean;
  self_deaf: boolean;
  self_mute: boolean;
}

export interface AutoReactConfig {
  enabled: boolean;
  reactions: Record<string, string[]>;
}

export interface Config {
  auto_react: AutoReactConfig;
  voice: VoiceConfig;
}
