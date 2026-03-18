import { useState, useEffect } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useMqttConfig, useUpdateMqttConfig, useTestMqttConnection } from "@/hooks/useMqttConfig";
import { toast } from "sonner";
import { Settings as SettingsIcon, Wifi, Loader2, Save, Radio, Moon, Sun, Timer } from "lucide-react";
import { useSchedulerInterval } from "@/hooks/useLoadScheduler";

export default function Settings() {
  const { data: config, isLoading } = useMqttConfig();
  const updateConfig = useUpdateMqttConfig();
  const testConnection = useTestMqttConnection();
  const [isDark, setIsDark] = useState(() => document.documentElement.classList.contains("dark"));
  const [schedulerMs, setSchedulerMs] = useSchedulerInterval();

  const handleSchedulerChange = (value: string) => {
    const ms = parseInt(value, 10);
    if (!isNaN(ms) && ms >= 1000) {
      setSchedulerMs(ms);
      window.dispatchEvent(new Event("scheduler-interval-changed"));
      toast.success(`Intervalo atualizado para ${ms}ms`);
    }
  };

  const toggleDarkMode = (checked: boolean) => {
    setIsDark(checked);
    document.documentElement.classList.toggle("dark", checked);
    localStorage.setItem("theme", checked ? "dark" : "light");
  };

  useEffect(() => {
    const saved = localStorage.getItem("theme");
    if (saved === "dark") {
      document.documentElement.classList.add("dark");
      setIsDark(true);
    }
  }, []);

  const [form, setForm] = useState({
    broker_host: "",
    broker_port: "8883",
    username: "",
    password: "",
    topic_prefix: "ems",
    qos: "1",
    use_tls: "true",
  });

  useEffect(() => {
    if (config) {
      setForm((prev) => ({ ...prev, ...config }));
    }
  }, [config]);

  const handleSave = () => {
    updateConfig.mutate(form, {
      onSuccess: () => toast.success("Configurações MQTT salvas com sucesso!"),
      onError: (err) => toast.error(`Erro ao salvar: ${err.message}`),
    });
  };

  const handleTest = () => {
    testConnection.mutate(undefined, {
      onSuccess: () => toast.success("Conexão MQTT testada com sucesso! Mensagem publicada em ems/test/ping"),
      onError: (err) => toast.error(`Falha no teste: ${err.message}`),
    });
  };

  if (isLoading) {
    return (
      <AppLayout>
        <div className="flex items-center gap-2 text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
          Carregando configurações...
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="space-y-6 max-w-2xl">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
            <SettingsIcon className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Configurações MQTT</h1>
            <p className="text-sm text-muted-foreground">Gerencie a conexão com o broker HiveMQ Cloud</p>
          </div>
        </div>

        {/* Broker Connection */}
        <Card>
          <CardHeader className="pb-4">
            <CardTitle className="text-base flex items-center gap-2">
              <Radio className="h-4 w-4 text-primary" />
              Conexão do Broker
            </CardTitle>
            <CardDescription>Endereço e credenciais do broker MQTT</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="sm:col-span-2 space-y-2">
                <Label htmlFor="broker_host">Host do Broker</Label>
                <Input
                  id="broker_host"
                  placeholder="xxxxx.s1.eu.hivemq.cloud"
                  value={form.broker_host}
                  onChange={(e) => setForm({ ...form, broker_host: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="broker_port">Porta</Label>
                <Input
                  id="broker_port"
                  placeholder="8883"
                  value={form.broker_port}
                  onChange={(e) => setForm({ ...form, broker_port: e.target.value })}
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="username">Usuário</Label>
                <Input
                  id="username"
                  placeholder="mqtt_user"
                  value={form.username}
                  onChange={(e) => setForm({ ...form, username: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Senha</Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="••••••••"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                />
              </div>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <Switch
                checked={form.use_tls === "true"}
                onCheckedChange={(checked) => setForm({ ...form, use_tls: checked ? "true" : "false" })}
              />
              <Label>Usar TLS/SSL</Label>
            </div>
          </CardContent>
        </Card>

        {/* Scheduler Interval */}
        <Card>
          <CardHeader className="pb-4">
            <CardTitle className="text-base flex items-center gap-2">
              <Timer className="h-4 w-4 text-primary" />
              Intervalo do Scheduler
            </CardTitle>
            <CardDescription>Frequência de atualização do status do sistema</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="scheduler_interval">Intervalo (ms)</Label>
                <Input
                  id="scheduler_interval"
                  type="number"
                  min={1000}
                  step={1000}
                  value={schedulerMs}
                  onChange={(e) => handleSchedulerChange(e.target.value)}
                />
                <p className="text-xs text-muted-foreground">
                  Mínimo: 1000ms. Atual: <strong>{(schedulerMs / 1000).toFixed(1)}s</strong>
                </p>
              </div>
              <div className="space-y-2">
                <Label>Presets</Label>
                <div className="flex gap-2 flex-wrap">
                  {[2000, 5000, 10000, 30000].map((ms) => (
                    <Button
                      key={ms}
                      variant={schedulerMs === ms ? "default" : "outline"}
                      size="sm"
                      onClick={() => handleSchedulerChange(String(ms))}
                    >
                      {ms / 1000}s
                    </Button>
                  ))}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Aparência */}
        <Card>
          <CardHeader className="pb-4">
            <CardTitle className="text-base flex items-center gap-2">
              {isDark ? <Moon className="h-4 w-4 text-primary" /> : <Sun className="h-4 w-4 text-primary" />}
              Aparência
            </CardTitle>
            <CardDescription>Personalize o visual da aplicação</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <div>
                <Label>Modo Escuro</Label>
                <p className="text-xs text-muted-foreground">Alternar entre tema claro e escuro</p>
              </div>
              <Switch checked={isDark} onCheckedChange={toggleDarkMode} />
            </div>
          </CardContent>
        </Card>
        {/* Topic Configuration */}
        <Card>
          <CardHeader className="pb-4">
            <CardTitle className="text-base flex items-center gap-2">
              <Wifi className="h-4 w-4 text-primary" />
              Configuração de Tópicos
            </CardTitle>
            <CardDescription>Prefixo dos tópicos e qualidade de serviço</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="topic_prefix">Prefixo dos Tópicos</Label>
                <Input
                  id="topic_prefix"
                  placeholder="ems"
                  value={form.topic_prefix}
                  onChange={(e) => setForm({ ...form, topic_prefix: e.target.value })}
                />
                <p className="text-xs text-muted-foreground">
                  Ex: <code className="bg-muted px-1 rounded">{form.topic_prefix || "devices"}/esp-13526563/command</code>
                </p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="qos">QoS (Qualidade de Serviço)</Label>
                <Select value={form.qos} onValueChange={(v) => setForm({ ...form, qos: v })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="0">0 - No máximo uma vez</SelectItem>
                    <SelectItem value="1">1 - Pelo menos uma vez</SelectItem>
                    <SelectItem value="2">2 - Exatamente uma vez</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Actions */}
        <div className="flex gap-3">
          <Button onClick={handleSave} disabled={updateConfig.isPending}>
            {updateConfig.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin mr-2" />
            ) : (
              <Save className="h-4 w-4 mr-2" />
            )}
            Salvar Configurações
          </Button>
          <Button variant="outline" onClick={handleTest} disabled={testConnection.isPending}>
            {testConnection.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin mr-2" />
            ) : (
              <Wifi className="h-4 w-4 mr-2" />
            )}
            Testar Conexão
          </Button>
        </div>
      </div>
    </AppLayout>
  );
}
