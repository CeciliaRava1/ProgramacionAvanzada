# Instalar docker

## Desinstalar versiones antiguas
for pkg in docker.io docker-doc docker-compose docker-compose-v2 podman-docker containerd runc; do sudo apt-get remove -y $pkg; done

## Configurar repositorio oficial
sudo apt-get update
sudo apt-get install -y ca-certificates curl

sudo install -m 0755 -d /etc/apt/keyrings
sudo curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
sudo chmod a+r /etc/apt/keyrings/docker.asc

echo \
  "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu \
  $(. /etc/os-release && echo "${UBUNTU_CODENAME:-$VERSION_CODENAME}") stable" | \
  sudo tee /etc/apt/sources.list.d/docker.list > /dev/null
sudo apt-get update

## Instalar docker
sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin

## Usar docker sin sudo
sudo usermod -aG docker $USER

## Verificar que docker arranque con el sistema
sudo systemctl is-enabled docker

## Aplicar lo del sudo
sudo apt install util-linux-extra
newgrp docker

## Verificar instalacion
docker run hello-world

## Colocar el .env en el proyecto y ejecutar el docker
docker compose up --build

