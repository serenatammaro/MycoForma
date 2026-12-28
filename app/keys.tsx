import React from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { AppButton, Body, Card, Screen, StatusBadge } from '../components/ui';
import { useIdentification } from '../hooks/IdentificationProvider';
import { useI18n } from '../hooks/useI18n';
import { spacing } from '../theme/colors';

/** Lists the keys this user may see; reached from "Inizia da qui" when there is not exactly one. */
export default function Keys() {
  const { t, l } = useI18n();
  const id = useIdentification();

  return (
    <Screen>
      {id.datasets.length === 0 ? (
        <Card tone="alt">
          <Body>{t.noKeyAvailable}</Body>
        </Card>
      ) : (
        id.datasets.map((ds) => (
          <View key={ds.id} style={{ gap: spacing.xs }}>
            <AppButton
              label={l(ds.title)}
              onPress={() => {
                id.start(ds.id);
                router.push('/identify');
              }}
            />
            <StatusBadge status={ds.status} />
          </View>
        ))
      )}
    </Screen>
  );
}
