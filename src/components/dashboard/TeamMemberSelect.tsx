import { useState } from "react";
import { Check, ChevronsUpDown, User } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { useOrgMembers } from "@/hooks/useOrgMembers";

interface TeamMemberSelectProps {
  selectedMembers: string[];
  onSelectionChange: (members: string[]) => void;
  excludeCurrentUser?: boolean;
}

const TeamMemberSelect = ({ 
  selectedMembers, 
  onSelectionChange,
  excludeCurrentUser = false // Changed to false to allow self-assignment for testing
}: TeamMemberSelectProps) => {
  const [open, setOpen] = useState(false);
  const { members, loading, currentUserId } = useOrgMembers();

  // Show all org members, optionally excluding current user
  const eligibleMembers = members.filter(m => 
    excludeCurrentUser ? m.id !== currentUserId : true
  );

  const toggleMember = (memberId: string) => {
    if (selectedMembers.includes(memberId)) {
      onSelectionChange(selectedMembers.filter(id => id !== memberId));
    } else {
      onSelectionChange([...selectedMembers, memberId]);
    }
  };

  const selectedMemberDetails = members.filter(m => selectedMembers.includes(m.id));

  return (
    <div className="space-y-2">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            role="combobox"
            aria-expanded={open}
            className="w-full justify-between"
            disabled={loading}
          >
            {selectedMembers.length > 0 
              ? `${selectedMembers.length} team member${selectedMembers.length > 1 ? "s" : ""} selected`
              : "Select team members..."
            }
            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-[300px] p-0">
          <Command>
            <CommandInput placeholder="Search team members..." />
            <CommandList>
              <CommandEmpty>No team members found.</CommandEmpty>
              <CommandGroup>
                {eligibleMembers.map((member) => (
                  <CommandItem
                    key={member.id}
                    value={member.full_name || member.id}
                    onSelect={() => toggleMember(member.id)}
                    className="cursor-pointer"
                  >
                    <div className="flex items-center gap-2 flex-1">
                      <Avatar className="h-6 w-6">
                        <AvatarImage src={member.avatar_url || undefined} />
                        <AvatarFallback className="text-xs">
                          {(member.full_name || "U").charAt(0).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">
                          {member.full_name || "Team Member"}
                        </p>
                        <p className="text-xs text-muted-foreground truncate capitalize">
                          {member.role}
                        </p>
                      </div>
                      <Badge variant="outline" className="text-xs capitalize">
                        {member.role}
                      </Badge>
                    </div>
                    <Check
                      className={cn(
                        "ml-2 h-4 w-4",
                        selectedMembers.includes(member.id) ? "opacity-100" : "opacity-0"
                      )}
                    />
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>

      {/* Selected Members Display */}
      {selectedMemberDetails.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {selectedMemberDetails.map(member => (
            <Badge 
              key={member.id} 
              variant="secondary" 
              className="gap-1 pr-1"
            >
              <User className="w-3 h-3" />
              <span className="text-xs">{member.full_name || "Team Member"}</span>
              <button
                onClick={() => toggleMember(member.id)}
                className="ml-1 hover:bg-muted rounded-full p-0.5"
              >
                <span className="sr-only">Remove</span>
                ×
              </button>
            </Badge>
          ))}
        </div>
      )}
    </div>
  );
};

export default TeamMemberSelect;
