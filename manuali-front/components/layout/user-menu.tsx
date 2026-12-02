"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/avatar";
import {
  UserIcon,
  Box,
  Star,
  LogOutIcon,
} from "lucide-react";
import { limparSessao, obterSessao } from "@/lib/auth";

interface UserMenuProps {
  isLoggedIn?: boolean; // Você também pode passar o objeto 'user?: User | null'
}

export function UserMenu({ isLoggedIn = false }: UserMenuProps) {
  const router = useRouter();
  const [sessaoAtiva, setSessaoAtiva] = useState(isLoggedIn);

  useEffect(() => {
    setSessaoAtiva(isLoggedIn || !!obterSessao());
  }, [isLoggedIn]);

  function handleLogout() {
    limparSessao();
    setSessaoAtiva(false);
    router.push("/login");
    router.refresh();
  }

  // 1. Se não estiver logado, retorna apenas o botão de Entrar
  if (!sessaoAtiva) {
    return (
      <Button nativeButton={false} render={<Link href="/login" />}>
        Entrar
      </Button>
    );
  }

  // 2. Se estiver logado, renderiza o seu DropdownMenu normalmente
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button variant="ghost" size="icon" className="rounded-full">
            <Avatar>
              <AvatarImage src="" alt="minha foto" />
              <AvatarFallback>M</AvatarFallback>
            </Avatar>
          </Button>
        }
      />
      <DropdownMenuContent>
        <DropdownMenuItem>
          <UserIcon />
          Minha conta
        </DropdownMenuItem>
        <DropdownMenuItem render={<Link href="/meus-pedidos" />}>
          <Box />
          Minhas compras
        </DropdownMenuItem>
        <DropdownMenuItem>
          <Star />
          Minhas avaliações
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onClick={handleLogout}>
          <LogOutIcon />
          Sair
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
