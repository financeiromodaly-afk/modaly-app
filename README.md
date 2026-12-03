# Modaly — app Android (versão 2)

O mesmo app serve para os motoristas e para a gestão. O papel é definido pelo e-mail: os e-mails da lista de gestores entram no modo gestão.

## Motorista
- Ponto com selfie (detecção de rosto no aparelho) e localização: entrada, saída almoço, volta almoço, saída. Alertas da Lei 13.103.
- Trajeto por GPS somente durante a jornada, com notificação fixa enquanto o GPS está ligado.
- Tarefas: status (a caminho, no local, concluída, problema), rota no Google Maps ou Waze, foto e assinatura de comprovante.
- Despesas: combustível (litros, R$/L, hodômetro), pedágio, multa, manutenção, estacionamento e ocorrência, com foto do recibo.
- Checklist do veículo com fotos.
- Botão SOS: localização e 30 s de áudio para a central.
- Chat com a gestão.
- Cadastro completo: CNH com EAR, CRLV e foto de referência do rosto.

## Gestor
- Equipe: cadastrar motorista (envia o link por e-mail), excluir motorista e liberar gestores.
- Localização ao vivo e alertas de SOS.
- Ficha do motorista: espelho do mês em PDF, trajeto no mapa com km rodados, selfies, checklists e cadastro.
- Tarefas com prioridade "urgente — executar agora".
- Despesas por mês e por motorista, com km/L.
- Mensagens e Veículos (vencimentos de CRLV, seguro e revisão).

## Infra
- Firebase (projeto `modaly-ponto`, plano gratuito Spark): Auth e Firestore. As fotos e áudios ficam no próprio Firestore, coleção `midias`.
- Regras de segurança: `firestore.rules`.
- O APK é gerado pelo GitHub Actions (`.github/workflows/android.yml`) a cada envio para `main` e é publicado em **Releases** como `modaly.apk`.
- Link fixo de download: https://github.com/financeiromodaly-afk/modaly-app/releases/latest/download/modaly.apk
