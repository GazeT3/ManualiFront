import {
    Sheet,
    SheetContent,
    SheetHeader,
    SheetTitle,
    SheetTrigger,
} from "@/components/ui/sheet"
import { Menu } from "lucide-react";
import { Logo } from "@/components/shared/logo";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button"

export function NavMenu() {
    return (
        <Sheet>
            <SheetTrigger className="md:hidden">
                <Menu />
            </SheetTrigger>
            <SheetContent side="left">
                <SheetHeader>
                    <SheetTitle><Logo /></SheetTitle>
                </SheetHeader>
                <nav className="flex flex-col">
                    <Link href="/acervo" className={buttonVariants({ variant: "secondary", size: "lg"})}>
                        Acervo completo
                    </Link>
                    <Link href="/lojas" className={buttonVariants({ variant: "secondary", size: "lg", className: "Justify-start" })}>
                        Artesãos
                    </Link>
                    <Link href="/sobre" className={buttonVariants({ variant: "secondary", size: "lg", className: "Justify-start" })}>
                        Sobre nós
                    </Link>
                </nav>
            </SheetContent>

        </Sheet>
    );
}

