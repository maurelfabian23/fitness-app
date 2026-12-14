import { ClipboardList, Utensils } from 'lucide-react-native';
import React, { useState } from 'react';
import { Pressable, View } from 'react-native';

import { AppText } from '@/src/components/AppText';
import { Card } from '@/src/components/Card';
import { Screen } from '@/src/components/Screen';

type PlansTab = 'plans' | 'meals';

export default function PlansScreen() {
  const [activeTab, setActiveTab] = useState<PlansTab>('plans');

  return (
    <Screen>
      <View className="mb-5">
        <AppText weight="extrabold" className="text-3xl text-white">
          Planes y Platos
        </AppText>
        <AppText className="mt-1 text-sm text-text-secondary">
          Organiza tus plantillas de dieta y comidas frecuentes
        </AppText>
      </View>

      {/* Pill Segmented Control (Img 1) */}
      <View className="mb-5 flex-row gap-2.5">
        {(
          [
            { key: 'plans', label: 'Planes de Dieta' },
            { key: 'meals', label: 'Platos Frecuentes' },
          ] as const
        ).map((tab) => {
          const active = activeTab === tab.key;
          return (
            <Pressable
              key={tab.key}
              onPress={() => setActiveTab(tab.key)}
              className={`flex-1 items-center rounded-full border py-3 ${
                active
                  ? 'border-lime-accent bg-lime-accent'
                  : 'border-border-subtle bg-surface'
              }`}
            >
              <AppText
                weight="bold"
                className={`text-sm ${
                  active ? 'text-obsidian' : 'text-text-secondary'
                }`}
              >
                {tab.label}
              </AppText>
            </Pressable>
          );
        })}
      </View>

      <Card className="items-center py-10">
        <View className="mb-4 h-14 w-14 items-center justify-center rounded-full bg-lime-accent/15">
          {activeTab === 'plans' ? (
            <ClipboardList size={26} color="#D2FF57" />
          ) : (
            <Utensils size={26} color="#D2FF57" />
          )}
        </View>
        <AppText weight="bold" className="text-center text-lg text-white">
          {activeTab === 'plans'
            ? 'Aún no tienes planes de dieta'
            : 'Aún no tienes platos frecuentes'}
        </AppText>
        <AppText className="mt-2 px-4 text-center text-xs leading-5 text-text-secondary">
          {activeTab === 'plans'
            ? 'En el Sprint 3 podrás crear plantillas de menú diario y aplicarlas a Hoy con un solo toque.'
            : 'En el Sprint 3 podrás guardar combinaciones frecuentes de alimentos para cargarlas más rápido.'}
        </AppText>
        <View className="mt-5 rounded-full border border-border-subtle bg-surface-elevated px-4 py-1.5">
          <AppText weight="semibold" className="text-xs text-lime-accent">
            Próximamente · Sprint 3
          </AppText>
        </View>
      </Card>
    </Screen>
  );
}
