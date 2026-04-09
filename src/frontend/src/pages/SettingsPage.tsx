import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  useGetNotificationSettings,
  useSaveNotificationSettings,
} from "../hooks/useQueries";

export default function SettingsPage() {
  const { data: settings } = useGetNotificationSettings();
  const saveSettings = useSaveNotificationSettings();

  const [enabled, setEnabled] = useState(true);
  const [thresholds, setThresholds] = useState<number[]>([30, 60, 90]);

  useEffect(() => {
    if (settings) {
      setEnabled(settings.enabled);
      setThresholds(settings.thresholdDays.map(Number));
    }
  }, [settings]);

  const handleSave = async () => {
    try {
      await saveSettings.mutateAsync({
        enabled,
        thresholdDays: thresholds.map(BigInt),
      });
      toast.success("Настройки сохранены");
    } catch (error) {
      toast.error("Ошибка при сохранении настроек");
      console.error(error);
    }
  };

  const toggleThreshold = (days: number) => {
    if (thresholds.includes(days)) {
      setThresholds(thresholds.filter((t) => t !== days));
    } else {
      setThresholds([...thresholds, days].sort((a, b) => a - b));
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold mb-2">Настройки</h1>
        <p className="text-muted-foreground">
          Управление уведомлениями и параметрами системы
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Уведомления</CardTitle>
          <CardDescription>
            Настройте параметры уведомлений об истечении гарантий
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label htmlFor="notifications-enabled">
                Включить уведомления
              </Label>
              <p className="text-sm text-muted-foreground">
                Получать уведомления об истекающих гарантиях
              </p>
            </div>
            <Switch
              id="notifications-enabled"
              checked={enabled}
              onCheckedChange={setEnabled}
            />
          </div>

          <div className="space-y-4">
            <Label>Пороги уведомлений (дней до истечения)</Label>
            <div className="space-y-3">
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="threshold-30"
                  checked={thresholds.includes(30)}
                  onCheckedChange={() => toggleThreshold(30)}
                />
                <label
                  htmlFor="threshold-30"
                  className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                >
                  30 дней (критический срок)
                </label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="threshold-60"
                  checked={thresholds.includes(60)}
                  onCheckedChange={() => toggleThreshold(60)}
                />
                <label
                  htmlFor="threshold-60"
                  className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                >
                  60 дней (требует внимания)
                </label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="threshold-90"
                  checked={thresholds.includes(90)}
                  onCheckedChange={() => toggleThreshold(90)}
                />
                <label
                  htmlFor="threshold-90"
                  className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                >
                  90 дней (планирование)
                </label>
              </div>
            </div>
          </div>

          <Button
            onClick={handleSave}
            disabled={saveSettings.isPending}
            className="bg-gradient-to-r from-blue-600 to-indigo-600"
          >
            {saveSettings.isPending ? "Сохранение..." : "Сохранить настройки"}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
